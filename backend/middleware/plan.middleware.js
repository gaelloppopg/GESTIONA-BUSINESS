'use strict';

const { query } = require('../config/database');
const { forbidden } = require('../utils/response');

/**
 * Devuelve los límites del plan actual del negocio.
 */
async function getPlanLimits(businessId) {
  const rows = await query(
    `SELECT p.*
     FROM subscriptions s
     JOIN subscription_plans p ON p.id = s.plan_id
     WHERE s.business_id = ? LIMIT 1`,
    [businessId]
  );
  return rows[0] || null;
}

/**
 * Middleware factory: checkPlanLimit('branches') | 'users' | 'products'
 */
function checkPlanLimit(resource) {
  return async (req, res, next) => {
    try {
      const { business_id } = req.user;
      const plan = await getPlanLimits(business_id);
      if (!plan) return forbidden(res, 'Sin plan activo.');

      let count = 0;
      if (resource === 'branches') {
        const r = await query(`SELECT COUNT(*) AS c FROM branches WHERE business_id = ? AND deleted_at IS NULL`, [business_id]);
        count = Number(r[0].c);
        if (count >= plan.max_branches) return forbidden(res, `Tu plan ${plan.name} permite máximo ${plan.max_branches} sucursales.`);
      }
      if (resource === 'users') {
        const r = await query(`SELECT COUNT(*) AS c FROM users WHERE business_id = ? AND deleted_at IS NULL`, [business_id]);
        count = Number(r[0].c);
        if (count >= plan.max_users) return forbidden(res, `Tu plan ${plan.name} permite máximo ${plan.max_users} usuarios.`);
      }
      if (resource === 'products') {
        const r = await query(`SELECT COUNT(*) AS c FROM products WHERE business_id = ? AND deleted_at IS NULL`, [business_id]);
        count = Number(r[0].c);
        if (count >= plan.max_products) return forbidden(res, `Tu plan ${plan.name} permite máximo ${plan.max_products} productos.`);
      }

      req.plan = plan;
      next();
    } catch (err) { next(err); }
  };
}

/**
 * Middleware factory: requireFeature('reports_avanzados') | 'multi_sucursal'...
 * Lee el JSON `features` del plan y comprueba si incluye la feature.
 */
function requireFeature(featureCode) {
  return async (req, res, next) => {
    try {
      const { business_id } = req.user;
      const plan = await getPlanLimits(business_id);
      if (!plan) return forbidden(res, 'Sin plan activo.');

      const features = typeof plan.features === 'string'
        ? JSON.parse(plan.features)
        : (plan.features || []);

      if (!features.includes(featureCode)) {
        return forbidden(res, `Tu plan ${plan.name} no incluye esta funcionalidad. Mejora tu plan.`);
      }
      next();
    } catch (err) { next(err); }
  };
}

module.exports = { getPlanLimits, checkPlanLimit, requireFeature };