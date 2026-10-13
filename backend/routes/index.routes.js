'use strict';

const { Router } = require('express');
const { ok } = require('../utils/response');

const router = Router();

router.get('/', (req, res) => {
  return ok(res, {
    name: 'Gestiona Business API',
    version: '0.1.0',
    status: 'running',
    timestamp: new Date().toISOString(),
  }, 'API Gestiona Business');
});

// ── Módulos ──
router.use('/auth', require('./auth.routes'));
router.use('/users', require('./users.routes'));
router.use('/branches', require('./branches.routes'));
router.use('/sales', require('./sales.routes'));
router.use('/kpis', require('./kpis.routes'));
router.use('/products', require('./products.routes'));
router.use('/inventory', require('./inventory.routes'));
router.use('/customers', require('./customers.routes'));
router.use('/cash', require('./cash.routes'));
router.use('/employees', require('./employees.routes'));
router.use('/audit', require('./audit.routes'));
router.use('/reports', require('./reports.routes'));
router.use('/notifications', require('./notifications.routes'));
router.use('/subscriptions', require('./subscriptions.routes'));
router.use('/payments', require('./payments.routes'));

module.exports = router;