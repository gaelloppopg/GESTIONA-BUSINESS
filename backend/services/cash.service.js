'use strict';

const { query } = require('../config/database');

/**
 * mysql2 no acepta `undefined` como bind param.
 * Convertimos cualquier undefined → null recursivamente.
 */
function sanitize(value) {
  return value === undefined ? null : value;
}

/**
 * Devuelve la sesión de caja abierta de una sucursal, o null.
 */
async function getOpenSession(conn, businessId, branchId) {
  const runner = conn ? conn.execute.bind(conn) : query;
  const rows = await runner(
    `SELECT * FROM cash_sessions
     WHERE business_id = ? AND branch_id = ? AND status = 'open'
     ORDER BY id DESC LIMIT 1`,
    [businessId, branchId]
  );
  return rows[0] || null;
}

/**
 * Registra un movimiento de caja. Requiere sesión abierta.
 */
async function recordMovement(conn, {
  sessionId, businessId, branchId, userId,
  movementType, amount, referenceType = null, referenceId = null, concept = null,
}) {
  await conn.execute(
    `INSERT INTO cash_movements
      (session_id, business_id, branch_id, user_id, movement_type, amount,
       reference_type, reference_id, concept)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sanitize(sessionId),
      sanitize(businessId),
      sanitize(branchId),
      sanitize(userId),
      sanitize(movementType),
      sanitize(amount),
      sanitize(referenceType),
      sanitize(referenceId),
      sanitize(concept),
    ]
  );
}

module.exports = { getOpenSession, recordMovement };