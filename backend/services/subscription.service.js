'use strict';

const { query, withTransaction } = require('../config/database');
const mpService = require('./mercadopago.service');
const logger = require('../utils/logger');

/**
 * Devuelve todos los planes activos.
 */
async function listPlans() {
  return query(
    `SELECT id, code, name, description, price_mxn, billing_period,
            max_businesses, max_branches, max_users, max_products, features
     FROM subscription_plans WHERE is_active = 1
     ORDER BY price_mxn ASC`
  );
}

/**
 * Devuelve la suscripción actual del negocio con datos del plan.
 */
async function getCurrent(businessId) {
  const rows = await query(
    `SELECT s.*, 
            p.code AS plan_code, p.name AS plan_name, p.price_mxn,
            p.max_businesses, p.max_branches, p.max_users, p.max_products,
            p.features
     FROM subscriptions s
     JOIN subscription_plans p ON p.id = s.plan_id
     WHERE s.business_id = ?
     LIMIT 1`,
    [businessId]
  );
  return rows[0] || null;
}

/**
 * Crea la suscripción inicial FREE para un negocio nuevo.
 */
async function createFreeSubscription(businessId) {
  const plans = await query(`SELECT id FROM subscription_plans WHERE code = 'free' LIMIT 1`);
  if (!plans[0]) throw new Error('No existe el plan FREE en el catálogo.');

  await query(
    `INSERT INTO subscriptions
      (business_id, plan_id, status, started_at, current_period_start, current_period_end)
     VALUES (?, ?, 'free', NOW(), NOW(), DATE_ADD(NOW(), INTERVAL 100 YEAR))`,
    [businessId, plans[0].id]
  );
}

/**
 * Inicia el proceso de cambio a un plan pago.
 * Crea una preapproval en MP y devuelve el init_point.
 */
async function startCheckout({ businessId, planCode, payerEmail }) {
  const plans = await query(
    `SELECT * FROM subscription_plans WHERE code = ? AND is_active = 1 LIMIT 1`,
    [planCode]
  );
  const plan = plans[0];
  if (!plan) {
    const err = new Error(`Plan "${planCode}" no encontrado.`);
    err.status = 404;
    throw err;
  }
  if (plan.price_mxn <= 0) {
    const err = new Error('El plan FREE no requiere pago.');
    err.status = 400;
    throw err;
  }

  // Crear preapproval en MP
  const mp = await mpService.createPreapproval({
    businessId,
    planId: plan.id,
    planName: plan.name,
    amount: plan.price_mxn,
    payerEmail,
    backUrl: `${process.env.APP_URL || 'http://localhost:3000'}/pages/owner/subscription.html`,
  });

  // Guardar/actualizar en subscriptions (status pending)
  const current = await getCurrent(businessId);

  if (current) {
    await query(
      `UPDATE subscriptions SET
        plan_id = ?, status = 'payment_failed',
        mercadopago_subscription_id = ?, mercadopago_plan_id = ?,
        init_point = ?, payer_email = ?,
        updated_at = NOW()
       WHERE business_id = ?`,
      [plan.id, mp.id, plan.mercadopago_plan_id || null, mp.init_point, payerEmail, businessId]
    );
  } else {
    await query(
      `INSERT INTO subscriptions
        (business_id, plan_id, status, mercadopago_subscription_id, mercadopago_plan_id, init_point, payer_email, started_at)
       VALUES (?, ?, 'payment_failed', ?, ?, ?, ?, NOW())`,
      [businessId, plan.id, mp.id, plan.mercadopago_plan_id || null, mp.init_point, payerEmail]
    );
  }

  return {
    init_point: mp.init_point,
    preapproval_id: mp.id,
    plan: { code: plan.code, name: plan.name, amount: plan.price_mxn },
  };
}

/**
 * Cancela la suscripción actual.
 */
async function cancel(businessId) {
  const current = await getCurrent(businessId);
  if (!current) {
    const err = new Error('No hay suscripción activa.');
    err.status = 404;
    throw err;
  }

  if (current.mercadopago_subscription_id) {
    try {
      await mpService.cancelPreapproval(current.mercadopago_subscription_id);
    } catch (err) {
      logger.warn('Error al cancelar en MP:', err.message);
    }
  }

  // Volver a FREE
  const plans = await query(`SELECT id FROM subscription_plans WHERE code = 'free' LIMIT 1`);
  await query(
    `UPDATE subscriptions SET
      plan_id = ?, status = 'canceled',
      canceled_at = NOW(),
      current_period_end = NOW()
     WHERE business_id = ?`,
    [plans[0].id, businessId]
  );

  // Crear nueva suscripción FREE
  await query(
    `UPDATE subscriptions SET status = 'free' WHERE business_id = ?`,
    [businessId]
  );

  return { status: 'canceled' };
}

/**
 * Actualiza el estado de la suscripción cuando llega un pago.
 */
async function markActive({ businessId, providerPaymentId, amount, status, rawPayload }) {
  return withTransaction(async (conn) => {
    // Registrar el pago
    const [sessRows] = await conn.execute(
      `SELECT id FROM subscriptions WHERE business_id = ? LIMIT 1`,
      [businessId]
    );
    const subscriptionId = sessRows[0]?.id || null;

    await conn.execute(
      `INSERT INTO payments
        (business_id, subscription_id, provider, provider_payment_id, amount, currency, status, raw_payload, paid_at)
       VALUES (?, ?, 'mercadopago', ?, ?, 'MXN', ?, ?, NOW())`,
      [businessId, subscriptionId, providerPaymentId, amount, status, JSON.stringify(rawPayload)]
    );

    // Actualizar suscripción
    if (status === 'approved') {
      await conn.execute(
        `UPDATE subscriptions SET
          status = 'active',
          last_payment_at = NOW(),
          next_payment_at = DATE_ADD(NOW(), INTERVAL 1 MONTH),
          failed_payments = 0
         WHERE business_id = ?`,
        [businessId]
      );
    } else if (status === 'rejected') {
      await conn.execute(
        `UPDATE subscriptions SET
          status = 'payment_failed',
          failed_payments = failed_payments + 1
         WHERE business_id = ?`,
        [businessId]
      );
    }

    return { updated: true };
  });
}

module.exports = {
  listPlans,
  getCurrent,
  createFreeSubscription,
  startCheckout,
  cancel,
  markActive,
};