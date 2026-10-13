'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/subscriptions.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();

// ⚠️ PÚBLICO (sin auth) — para landing y página de precios
router.get('/plans', ctrl.listPlans);

// ── Rutas autenticadas ──
router.use(requireAuth);
router.get('/current', requirePermission('subscription.view'), ctrl.current);
router.post('/checkout', requirePermission('subscription.manage'), ctrl.checkout);
router.post('/cancel', requirePermission('subscription.manage'), ctrl.cancelSubscription);

module.exports = router;