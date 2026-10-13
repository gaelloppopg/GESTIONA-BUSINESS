'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/sales.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { createSaleRules, cancelSaleRules } = require('../validators/sale.validator');

const router = Router();

router.use(requireAuth);

router.get('/', requirePermission('sales.view'), ctrl.list);
router.post('/', requirePermission('sales.create'), createSaleRules, ctrl.create);
router.get('/:id', requirePermission('sales.view'), ctrl.getOne);
router.post('/:id/cancel', requirePermission('sales.cancel'), cancelSaleRules, ctrl.cancel);
router.get('/products-available', requirePermission('products.view'), ctrl.productsAvailable);

module.exports = router;