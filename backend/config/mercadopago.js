'use strict';

const { MercadoPagoConfig, PreApproval, PreApprovalPlan, Payment } = require('mercadopago');
const env = require('./env');
const logger = require('../utils/logger');

let client = null;
let preApproval = null;
let preApprovalPlan = null;
let payment = null;

function init() {
  if (client) return;

  const accessToken = env.mercadopago.accessToken;
  if (!accessToken) {
    logger.warn('Mercado Pago: MERCADOPAGO_ACCESS_TOKEN no está configurado. Los pagos no funcionarán.');
    return;
  }

  client = new MercadoPagoConfig({
    accessToken,
    options: { timeout: 10000 },
  });

  preApproval = new PreApproval(client);
  preApprovalPlan = new PreApprovalPlan(client);
  payment = new Payment(client);

  logger.success('Mercado Pago inicializado.');
}

function isConfigured() {
  return !!env.mercadopago.accessToken;
}

function get() {
  if (!client) init();
  return { client, preApproval, preApprovalPlan, payment };
}

module.exports = {
  init,
  isConfigured,
  get,
};