'use strict';

const { query } = require('../config/database');

/**
 * Registra un movimiento en el kardex (inventory_movements).
 * Se llama SIEMPRE dentro de una transacción.
 */
async function record(conn, data) {
  const {
    businessId, branchId, productId,
    movementType, quantity, quantityBefore, quantityAfter,
    unitCost = null, referenceType = null, referenceId = null,
    reason = null, notes = null, userId = null,
  } = data;

  const [result] = await conn.execute(
    `INSERT INTO inventory_movements
      (business_id, branch_id, product_id, movement_type, quantity,
       quantity_before, quantity_after, unit_cost, reference_type, reference_id,
       reason, notes, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      businessId, branchId, productId, movementType, quantity,
      quantityBefore, quantityAfter, unitCost, referenceType, referenceId,
      reason, notes, userId,
    ]
  );
  return result.insertId;
}

/**
 * Historial de movimientos de un producto.
 */
async function listByProduct(productId, { limit = 50, offset = 0 } = {}) {
  return query(
    `SELECT m.*, u.first_name, u.last_name, b.name AS branch_name
     FROM inventory_movements m
     LEFT JOIN users u ON u.id = m.user_id
     LEFT JOIN branches b ON b.id = m.branch_id
     WHERE m.product_id = ?
     ORDER BY m.created_at DESC
     LIMIT ? OFFSET ?`,
    [productId, Number(limit), Number(offset)]
  );
}

module.exports = { record, listByProduct };