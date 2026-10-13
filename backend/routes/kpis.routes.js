'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/kpis.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();

router.use(requireAuth);

router.get('/dashboard', requirePermission('dashboard.view'), ctrl.dashboard);
router.get('/sales-chart', requirePermission('kpis.view'), ctrl.salesChart);
router.get('/top-products', requirePermission('kpis.view'), ctrl.topProducts);
router.get('/branches-comparison', requirePermission('kpis.view'), ctrl.branchesComparison);
router.get('/low-stock', requirePermission('inventory.view'), ctrl.lowStock);
router.get('/recent-activity', requirePermission('audit.view'), ctrl.recentActivity);
router.get('/payment-methods', requirePermission('kpis.view'), ctrl.paymentMethods);

module.exports = router;