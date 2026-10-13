'use strict';

const { query } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Escribe una entrada en audit_logs.
 * No lanza si falla: solo avisa en logs.
 */
async function log({
  businessId = null,
  branchId = null,
  userId = null,
  sessionId = null,
  action,
  entityType = null,
  entityId = null,
  before = null,
  after = null,
  ip = null,
  userAgent = null,
  status = 'success',
  message = null,
  conn = null,
}) {
  try {
    const runner = conn ? conn.execute.bind(conn) : query;
    await runner(
      `INSERT INTO audit_logs
        (business_id, branch_id, user_id, session_id, action, entity_type, entity_id,
         before_data, after_data, ip_address, user_agent, status, message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        businessId, branchId, userId, sessionId,
        action, entityType, entityId,
        before ? JSON.stringify(before) : null,
        after ? JSON.stringify(after) : null,
        ip, userAgent, status, message,
      ]
    );
  } catch (err) {
    logger.warn('No se pudo escribir auditoría:', err.message);
  }
}

module.exports = { log };