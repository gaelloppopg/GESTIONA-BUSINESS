'use strict';

const { query } = require('../config/database');
const mpService = require('../services/mercadopago.service');
const subService = require('../services/subscription.service');
const logger = require('../utils/logger');

/**
 * Webhook público de Mercado Pago.
 * MP envía POST con { type, data: { id } } cuando hay un evento.
 */
async function mercadopagoWebhook(req, res) {
  try {
    // Guardar el evento crudo para auditoría
    const eventType = req.body?.type || req.query?.type || 'unknown';
    const eventId = req.body?.data?.id || req.query?.['data.id'] || null;

    await query(
      `INSERT INTO payment_events
        (provider, event_type, provider_event_id, payload, processed)
       VALUES ('mercadopago', ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
      [eventType, String(eventId || ''), JSON.stringify(req.body || {})]
    );

    // Responder 200 rápido (MP reintenta si no)
    res.status(200).send('OK');

    // Procesar en background
    processEvent(eventType, eventId).catch((err) => {
      logger.error('Error procesando evento MP:', err.message);
    });
  } catch (err) {
    logger.error('Error en webhook:', err.message);
    res.status(200).send('OK'); // siempre 200 para que MP no reintente
  }
}

async function processEvent(type, id) {
  if (!id) return;

  // Eventos de tipo "subscription_preapproval"
  if (type === 'subscription_preapproval' || type === 'preapproval') {
    const preapproval = await mpService.getPreapproval(id);
    logger.info(`Preapproval ${id} status=${preapproval.status}`);

    // Buscar la suscripción por mercadopago_subscription_id
    const rows = await query(
      `SELECT business_id FROM subscriptions WHERE mercadopago_subscription_id = ? LIMIT 1`,
      [id]
    );
    if (!rows[0]) return;

    const statusMap = {
      authorized: 'active',
      paused: 'paused',
      canceled: 'canceled',
      pending: 'payment_failed',
    };

    await query(
      `UPDATE subscriptions SET status = ?, updated_at = NOW() WHERE business_id = ?`,
      [statusMap[preapproval.status] || 'payment_failed', rows[0].business_id]
    );
  }

  // Eventos de tipo "payment"
  if (type === 'payment') {
    const pay = await mpService.getPayment(id);

    // Extraer business_id del external_reference (formato: business_X_plan_Y)
    const extRef = pay.external_reference || '';
    const match = extRef.match(/business_(\d+)_plan_(\d+)/);
    if (!match) return;

    const businessId = Number(match[1]);

    await subService.markActive({
      businessId,
      providerPaymentId: String(pay.id),
      amount: pay.transaction_amount,
      status: pay.status === 'approved' ? 'approved' : 'rejected',
      rawPayload: pay,
    });
  }

  // Marcar evento como procesado
  await query(
    `UPDATE payment_events SET processed = 1, processed_at = NOW()
     WHERE provider_event_id = ?`,
    [String(id)]
  );
}

module.exports = { mercadopagoWebhook };