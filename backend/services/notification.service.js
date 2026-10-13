'use strict';

const { query } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Crea una notificación en BD y la emite por Socket.IO.
 */
async function create({
  businessId,
  branchId = null,
  userId = null,
  type,
  title,
  message = null,
  severity = 'info',
  referenceType = null,
  referenceId = null,
  conn = null,
}) {
  const runner = conn ? conn.execute.bind(conn) : query;
  const result = await runner(
    `INSERT INTO notifications
      (business_id, branch_id, user_id, type, title, message, severity, reference_type, reference_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [businessId, branchId, userId, type, title, message, severity, referenceType, referenceId]
  );

  const notificationId = result.insertId || (result[0] && result[0].insertId);

  // Emitir por socket si está inicializado
  try {
    const { getIO } = require('../config/socket');
    const io = getIO();
    const payload = {
      id: notificationId,
      business_id: businessId,
      branch_id: branchId,
      user_id: userId,
      type, title, message, severity,
      reference_type: referenceType,
      reference_id: referenceId,
      created_at: new Date().toISOString(),
    };
    io.to(`business:${businessId}`).emit('notification:new', payload);
  } catch (err) {
    logger.debug('Socket no disponible para notificación:', err.message);
  }

  return notificationId;
}

module.exports = { create };