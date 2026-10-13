'use strict';

const { query } = require('../config/database');

/**
 * Carga la suscripción + plan del negocio en req.subscription.
 * No bloquea, solo informa.
 */
async function loadSubscription(req, res, next) {
  try {
    if (!req.user?.business_id) return next();

    const rows = await query(
      `SELECT s.id AS subscription_id, s.status AS subscription_status,
              s.current_period_end, s.next_payment_at, s.failed_payments,
              p.id AS plan_id, p.code AS plan_code, p.name AS plan_name,
              p.price_mxn, p.max_businesses, p.max_branches, p.max_users,
              p.max_products, p.features
       FROM subscriptions s
       JOIN subscription_plans p ON p.id = s.plan_id
       WHERE s.business_id = ?
       LIMIT 1`,
      [req.user.business_id]
    );

    req.subscription = rows[0] || null;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Exige que el plan sea al menos uno de los permitidos.
 * Uso: requirePlan('business','enterprise')
 */
function requirePlan(...planCodes) {
  return (req, res, next) => {
    if (!req.subscription) {
      return res.status(403).json({ ok: false, message: 'Sin suscripción activa.' });
    }
    if (!planCodes.includes(req.subscription.plan_code)) {
      return res.status(403).json({
        ok: false,
        code: 'PLAN_REQUIRED',
        message: `Esta función requiere un plan superior (${planCodes.join(' o ')}).`,
        current_plan: req.subscription.plan_code,
        required_plans: planCodes,
      });
    }
    next();
  };
}

/**
 * Exige una feature específica del JSON `features`.
 * Uso: requireFeature('reportes_avanzados')
 */
function requireFeature(featureCode) {
  return (req, res, next) => {
    if (!req.subscription) {
      return res.status(403).json({ ok: false, message: 'Sin suscripción activa.' });
    }
    const raw = req.subscription.features;
    const features = typeof raw === 'string' ? JSON.parse(raw) : (raw || []);
    if (!features.includes(featureCode)) {
      return res.status(403).json({
        ok: false,
        code: 'FEATURE_REQUIRED',
        message: 'Tu plan no incluye esta función. Mejora tu plan para desbloquearla.',
        feature: featureCode,
        current_plan: req.subscription.plan_code,
      });
    }
    next();
  };
}

module.exports = { loadSubscription, requirePlan, requireFeature };