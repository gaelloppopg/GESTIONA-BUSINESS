'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/payments.controller');

const router = Router();

// Endpoint público (MP no envía JWT)
router.post('/mercadopago/webhook', ctrl.mercadopagoWebhook);

module.exports = router;