'use strict';

const { query } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Detecta múltiples intentos de login fallidos en poco tiempo.
 * Se llama tras cada login fallido.
 */
async function detectBruteForce(email, ip) {
  const rows = await query(
    `SELECT COUNT(*) AS attempts
     FROM login_attempts
     WHERE (email = ? OR ip_address = ?)
       AND success = 0
       AND created_at >= NOW() - INTERVAL 10 MINUTE`,
    [email, ip]
  );

  const attempts = Number(rows[0].attempts);

  if (attempts >= 10) {
    logger.warn(`[ANOMALY] Brute force detectado: ${email} desde ${ip} (${attempts} intentos)`);

    // Registrar alerta de anomalía
    try {
      await query(
        `INSERT INTO anomaly_alerts
          (business_id, rule_code, severity, description, context)
         VALUES (NULL, 'auth.brute_force', 'high', ?, ?)`,
        [
          `Múltiples intentos fallidos para ${email}`,
          JSON.stringify({ email, ip, attempts }),
        ]
      );
    } catch (err) {
      logger.warn('No se pudo registrar la alerta:', err.message);
    }

    return { detected: true, attempts, level: 'high' };
  }

  if (attempts >= 5) {
    return { detected: true, attempts, level: 'medium' };
  }

  return { detected: false, attempts };
}

/**
 * Detecta múltiples cancelaciones de ventas por un usuario.
 */
async function detectExcessiveCancellations(userId, businessId) {
  const rows = await query(
    `SELECT COUNT(*) AS cancellations
     FROM sales
     WHERE business_id = ? AND canceled_by = ?
       AND canceled_at >= NOW() - INTERVAL 30 MINUTE`,
    [businessId, userId]
  );

  const cancellations = Number(rows[0].cancellations);

  if (cancellations >= 5) {
    logger.warn(`[ANOMALY] Cancelaciones excesivas: user ${userId} (${cancellations})`);

    try {
      await query(
        `INSERT INTO anomaly_alerts
          (business_id, user_id, rule_code, severity, description, context)
         VALUES (?, ?, 'sales.excessive_cancel', 'high', ?, ?)`,
        [
          businessId,
          userId,
          `Usuario ${userId} canceló ${cancellations} ventas en 30 min`,
          JSON.stringify({ userId, cancellations }),
        ]
      );
    } catch (err) {
      logger.warn('No se pudo registrar la alerta:', err.message);
    }

    return { detected: true, cancellations, level: 'high' };
  }

  return { detected: false, cancellations };
}

/**
 * Detecta ajustes de inventario masivos.
 */
async function detectInventoryBurst(userId, businessId) {
  const rows = await query(
    `SELECT COUNT(*) AS adjustments
     FROM inventory_movements
     WHERE business_id = ? AND user_id = ?
       AND movement_type = 'adjustment'
       AND created_at >= NOW() - INTERVAL 10 MINUTE`,
    [businessId, userId]
  );

  const adjustments = Number(rows[0].adjustments);

  if (adjustments >= 15) {
    logger.warn(`[ANOMALY] Ajustes masivos: user ${userId} (${adjustments})`);

    try {
      await query(
        `INSERT INTO anomaly_alerts
          (business_id, user_id, rule_code, severity, description, context)
         VALUES (?, ?, 'inventory.adjust.burst', 'high', ?, ?)`,
        [
          businessId,
          userId,
          `Usuario ${userId} hizo ${adjustments} ajustes en 10 min`,
          JSON.stringify({ userId, adjustments }),
        ]
      );
    } catch (err) {
      logger.warn('No se pudo registrar la alerta:', err.message);
    }

    return { detected: true, adjustments, level: 'high' };
  }

  return { detected: false, adjustments };
}

module.exports = {
  detectBruteForce,
  detectExcessiveCancellations,
  detectInventoryBurst,
};