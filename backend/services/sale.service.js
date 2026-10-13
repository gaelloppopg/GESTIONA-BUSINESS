'use strict';

const { withTransaction, query } = require('../config/database');
const saleModel = require('../models/sale.model');
const inventoryService = require('./inventory.service');
const movementService = require('./movement.service');
const cashService = require('./cash.service');
const auditService = require('./audit.service');
const notificationService = require('./notification.service');
const { getIO } = require('../config/socket');
const logger = require('../utils/logger');

// ══════════════════════════════════════════════════════════════
// CREAR VENTA
// ══════════════════════════════════════════════════════════════
async function createSale({
  businessId, branchId, userId, customerId = null,
  items, payments, discount = 0, notes = null,
}, meta = {}) {
  const result = await withTransaction(async (conn) => {
    // 1. Validar sucursal
    const [branchRows] = await conn.execute(
      `SELECT id FROM branches WHERE id = ? AND business_id = ? AND status = 'active'`,
      [branchId, businessId]
    );
    if (branchRows.length === 0) {
      const err = new Error('Sucursal inválida.');
      err.status = 400;
      throw err;
    }

    // 2. Cargar productos y calcular totales
    let subtotal = 0;
    const enrichedItems = [];

    for (const item of items) {
      const [prodRows] = await conn.execute(
        `SELECT id, name, price, cost, tax_rate, track_stock, status
         FROM products
         WHERE id = ? AND business_id = ? AND deleted_at IS NULL`,
        [item.product_id, businessId]
      );
      const product = prodRows[0];
      if (!product) {
        const err = new Error(`Producto ${item.product_id} no encontrado.`);
        err.status = 400;
        throw err;
      }
      if (product.status !== 'active') {
        const err = new Error(`Producto "${product.name}" no está activo.`);
        err.status = 400;
        throw err;
      }

      const unitPrice = item.unit_price != null ? Number(item.unit_price) : Number(product.price);
      const qty = Number(item.quantity);
      const lineDiscount = Number(item.discount || 0);
      const lineSubtotal = unitPrice * qty - lineDiscount;
      const taxRate = Number(product.tax_rate) || 0;
      const lineTax = +(lineSubtotal * (taxRate / 100)).toFixed(2);
      const lineTotal = +(lineSubtotal + lineTax).toFixed(2);

      subtotal += lineSubtotal;

      enrichedItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: qty,
        unit_price: unitPrice,
        unit_cost: Number(product.cost) || 0,
        discount: lineDiscount,
        tax_rate: taxRate,
        line_subtotal: +lineSubtotal.toFixed(2),
        line_tax: lineTax,
        line_total: lineTotal,
        track_stock: !!product.track_stock,
      });
    }

    const globalDiscount = Number(discount) || 0;
    const taxableBase = subtotal - globalDiscount;
    const totalTax = enrichedItems.reduce((s, it) => s + it.line_tax, 0);
    const total = +(taxableBase + totalTax).toFixed(2);

    // 3. Validar pagos
    const totalPaid = payments.reduce((s, p) => s + Number(p.amount), 0);
    if (totalPaid + 0.01 < total) {
      const err = new Error(`Pago insuficiente. Total: ${total}, pagado: ${totalPaid}`);
      err.status = 400;
      throw err;
    }
    const changeDue = +(totalPaid - total).toFixed(2);

    // 4. Descontar inventario + kardex
    for (const it of enrichedItems) {
      if (!it.track_stock) continue;

      const { before, after } = await inventoryService.applyDelta(conn, {
        businessId, branchId, productId: it.product_id, delta: -it.quantity,
      });

      await movementService.record(conn, {
        businessId, branchId, productId: it.product_id,
        movementType: 'sale',
        quantity: -it.quantity,
        quantityBefore: before,
        quantityAfter: after,
        unitCost: it.unit_cost,
        referenceType: 'sale',
        referenceId: null,
        userId,
        reason: 'Venta',
      });
    }

    // 5. Insertar venta
    const folio = await saleModel.nextFolio(businessId);
    const [saleResult] = await conn.execute(
      `INSERT INTO sales
        (business_id, branch_id, user_id, customer_id, folio,
         subtotal, discount, tax, total, paid, change_due, status, notes, sold_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?, NOW())`,
      [businessId, branchId, userId, customerId, folio,
       +subtotal.toFixed(2), globalDiscount, +totalTax.toFixed(2), total,
       +totalPaid.toFixed(2), changeDue, notes]
    );
    const saleId = saleResult.insertId;

    // 6. Insertar items
    for (const it of enrichedItems) {
      await conn.execute(
        `INSERT INTO sale_items
          (sale_id, product_id, product_name, quantity, unit_price, unit_cost,
           discount, tax_rate, line_subtotal, line_tax, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [saleId, it.product_id, it.product_name, it.quantity, it.unit_price,
         it.unit_cost, it.discount, it.tax_rate, it.line_subtotal, it.line_tax, it.line_total]
      );
    }

    // 7. Insertar pagos
    for (const p of payments) {
      await conn.execute(
        `INSERT INTO sale_payments (sale_id, method, amount, reference)
         VALUES (?, ?, ?, ?)`,
        [saleId, p.method, Number(p.amount), p.reference || null]
      );
    }

    // 8. Actualizar reference_id de los movimientos de kardex
    await conn.execute(
      `UPDATE inventory_movements
       SET reference_id = ?
       WHERE reference_type = 'sale' AND reference_id IS NULL
         AND user_id = ? AND created_at >= NOW() - INTERVAL 5 SECOND`,
      [saleId, userId]
    );

    // 9. Caja: SOLO si hay sesión abierta
    const cashSession = await cashService.getOpenSession(conn, businessId, branchId);
    if (cashSession && cashSession.id) {
      const cashPayments = payments.filter((p) => p.method === 'cash');
      for (const cp of cashPayments) {
        await cashService.recordMovement(conn, {
          sessionId: cashSession.id,
          businessId: businessId,
          branchId: branchId,
          userId: userId,
          movementType: 'sale',
          amount: Number(cp.amount),
          referenceType: 'sale',
          referenceId: saleId,
          concept: `Venta ${folio}`,
        });
      }
      await conn.execute(
        `UPDATE cash_sessions
         SET total_sales = total_sales + ?
         WHERE id = ?`,
        [+totalPaid.toFixed(2), cashSession.id]
      );
    } else {
      logger.warn(`Venta ${folio}: no hay caja abierta en sucursal ${branchId}. Se omite movimiento de caja.`);
    }

    // 10. Auditoría
    await auditService.log({
      businessId, branchId, userId,
      action: 'sale.create',
      entityType: 'sale',
      entityId: saleId,
      after: { folio, total, items: enrichedItems.length },
      ip: meta.ip,
      userAgent: meta.userAgent,
      conn,
      message: `Venta ${folio} por ${total}`,
    });

    return { saleId, folio, total, changeDue, items: enrichedItems.length };
  });

  // Fuera de la transacción: notificación + socket
  try {
    await notificationService.create({
      businessId, branchId,
      type: 'sale.created',
      title: 'Nueva venta',
      message: `Venta ${result.folio} por $${result.total}`,
      severity: 'success',
      referenceType: 'sale',
      referenceId: result.saleId,
    });

    try {
      const io = getIO();
      io.to(`business:${businessId}`).emit('sale:created', {
        saleId: result.saleId,
        folio: result.folio,
        total: result.total,
        branchId,
        userId,
        at: new Date().toISOString(),
      });
    } catch (err) {
      logger.debug('Socket no disponible:', err.message);
    }
  } catch (err) {
    logger.warn('No se pudo notificar venta:', err.message);
  }

  return result;
}

// ══════════════════════════════════════════════════════════════
// CANCELAR VENTA
// ══════════════════════════════════════════════════════════════
async function cancelSale({ saleId, businessId, userId, reason }, meta = {}) {
  return withTransaction(async (conn) => {
    const [rows] = await conn.execute(
      `SELECT * FROM sales WHERE id = ? AND business_id = ? FOR UPDATE`,
      [saleId, businessId]
    );
    const sale = rows[0];
    if (!sale) {
      const err = new Error('Venta no encontrada.');
      err.status = 404;
      throw err;
    }
    if (sale.status !== 'completed') {
      const err = new Error(`No se puede cancelar una venta en estado "${sale.status}".`);
      err.status = 400;
      throw err;
    }

    const [itemRows] = await conn.execute(
      `SELECT * FROM sale_items WHERE sale_id = ?`,
      [saleId]
    );

    for (const it of itemRows) {
      const { before, after } = await inventoryService.applyDelta(conn, {
        businessId, branchId: sale.branch_id, productId: it.product_id,
        delta: Number(it.quantity),
      });

      await movementService.record(conn, {
        businessId, branchId: sale.branch_id, productId: it.product_id,
        movementType: 'cancel',
        quantity: Number(it.quantity),
        quantityBefore: before,
        quantityAfter: after,
        referenceType: 'sale',
        referenceId: saleId,
        reason: `Cancelación: ${reason}`,
        userId,
      });
    }

    await conn.execute(
      `UPDATE sales
       SET status = 'canceled', canceled_at = NOW(), canceled_by = ?, cancel_reason = ?
       WHERE id = ?`,
      [userId, reason, saleId]
    );

    await auditService.log({
      businessId, branchId: sale.branch_id, userId,
      action: 'sale.cancel',
      entityType: 'sale',
      entityId: saleId,
      before: { status: sale.status, total: sale.total },
      after: { status: 'canceled', reason },
      ip: meta.ip,
      userAgent: meta.userAgent,
      conn,
      message: `Venta ${sale.folio} cancelada: ${reason}`,
    });

    return { saleId, folio: sale.folio, status: 'canceled' };
  });
}

// ══════════════════════════════════════════════════════════════
// LECTURA
// ══════════════════════════════════════════════════════════════
async function getSale(id, businessId) {
  const sale = await saleModel.findById(id);
  if (!sale || sale.business_id !== businessId) {
    const err = new Error('Venta no encontrada.');
    err.status = 404;
    throw err;
  }
  const items = await saleModel.findItems(id);
  const payments = await saleModel.findPayments(id);
  return { ...sale, items, payments };
}

async function listSales(businessId, filters) {
  return saleModel.listByBusiness(businessId, filters);
}

module.exports = { createSale, cancelSale, getSale, listSales };