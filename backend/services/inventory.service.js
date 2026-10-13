'use strict';

const { query } = require('../config/database');

/**
 * Obtiene el stock actual de un producto en una sucursal (bloqueo de fila).
 * Se usa dentro de transacciones para evitar condiciones de carrera.
 */
async function getStockForUpdate(conn, businessId, branchId, productId) {
  const [rows] = await conn.execute(
    `SELECT id, quantity FROM inventory
     WHERE business_id = ? AND branch_id = ? AND product_id = ?
     FOR UPDATE`,
    [businessId, branchId, productId]
  );
  return rows[0] || null;
}

/**
 * Crea o actualiza la fila de inventario.
 * Devuelve { before, after }.
 */
async function applyDelta(conn, { businessId, branchId, productId, delta }) {
  const current = await getStockForUpdate(conn, businessId, branchId, productId);

  if (!current) {
    // No existe fila → la creamos
    const before = 0;
    const after = delta;
    if (after < 0) {
      const err = new Error('Stock insuficiente.');
      err.status = 400;
      throw err;
    }
    await conn.execute(
      `INSERT INTO inventory (business_id, branch_id, product_id, quantity, last_movement_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [businessId, branchId, productId, after]
    );
    return { before, after };
  }

  const before = Number(current.quantity);
  const after = before + delta;

  if (after < 0) {
    const err = new Error(`Stock insuficiente (disponible: ${before}).`);
    err.status = 400;
    throw err;
  }

  await conn.execute(
    `UPDATE inventory
     SET quantity = ?, last_movement_at = NOW()
     WHERE id = ?`,
    [after, current.id]
  );

  return { before, after };
}

/**
 * Consulta simple de stock.
 */
async function getStock(businessId, branchId, productId) {
  const rows = await query(
    `SELECT quantity FROM inventory
     WHERE business_id = ? AND branch_id = ? AND product_id = ?`,
    [businessId, branchId, productId]
  );
  return rows[0] ? Number(rows[0].quantity) : 0;
}

/**
 * Lista productos con su stock actual en una sucursal.
 */
async function listProductsWithStock(businessId, branchId) {
  return query(
    `SELECT 
       p.id, p.sku, p.name, p.price, p.tax_rate, p.unit, p.cost,
       COALESCE(i.quantity, 0) AS quantity,
       p.track_stock
     FROM products p
     LEFT JOIN inventory i ON i.product_id = p.id AND i.branch_id = ?
     WHERE p.business_id = ? AND p.status = 'active' AND p.deleted_at IS NULL
     ORDER BY p.name ASC`,
    [branchId, businessId]
  );
}

module.exports = { getStockForUpdate, applyDelta, getStock,  listProductsWithStock };

