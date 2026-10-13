'use strict';

const mp = require('../config/mercadopago');
const env = require('../config/env');
const logger = require('../utils/logger');
const { encrypt, decrypt } = require('../security/encryption');
const { query } = require('../config/database');

// ══════════════════════════════════════════════════════════════
// Credenciales por negocio (multi-tenant, cifradas)
// ══════════════════════════════════════════════════════════════

async function saveAccessToken(businessId, token) {
  const encrypted = encrypt(token);
  await query(
    `UPDATE businesses SET mercadopago_token_encrypted = ? WHERE id = ?`,
    [encrypted, businessId]
  );
}

async function getAccessToken(businessId) {
  const rows = await query(
    `SELECT mercadopago_token_encrypted FROM businesses WHERE id = ?`,
    [businessId]
  );
  if (!rows[0]?.mercadopago_token_encrypted) return null;
  return decrypt(rows[0].mercadopago_token_encrypted);
}

async function savePublicKey(businessId, publicKey) {
  const encrypted = encrypt(publicKey);
  await query(
    `UPDATE businesses SET mercadopago_public_key_encrypted = ? WHERE id = ?`,
    [encrypted, businessId]
  );
}

async function getPublicKey(businessId) {
  const rows = await query(
    `SELECT mercadopago_public_key_encrypted FROM businesses WHERE id = ?`,
    [businessId]
  );
  if (!rows[0]?.mercadopago_public_key_encrypted) return null;
  return decrypt(rows[0].mercadopago_public_key_encrypted);
}

// ══════════════════════════════════════════════════════════════
// Preapproval Plans (plantillas de suscripción)
// ══════════════════════════════════════════════════════════════

async function createPreapprovalPlan({
  code, name, description, amount, frequency = 1, frequencyType = 'months',
}) {
  if (!mp.isConfigured()) throw new Error('Mercado Pago no está configurado.');

  const { preApprovalPlan } = mp.get();
  const body = {
    reason: `Gestiona Business - Plan ${name}`,
    auto_recurring: {
      frequency,
      frequency_type: frequencyType,
      transaction_amount: Number(amount),
      currency_id: 'MXN',
    },
    payment_methods_allowed: {
      payment_types: [{ id: 'credit_card' }, { id: 'debit_card' }],
    },
    back_url: `${env.appUrl}/pages/owner/subscription.html?status=success`,
    status: 'active',
  };

  const result = await preApprovalPlan.create({ body });
  logger.info(`Plan MP creado: ${code} → ${result.id}`);
  return result;
}

// ══════════════════════════════════════════════════════════════
// Preapprovals (suscripciones individuales)
// ══════════════════════════════════════════════════════════════

async function createPreapproval({
  businessId, planId, planName, amount, payerEmail, backUrl,
}) {
  if (!mp.isConfigured()) throw new Error('Mercado Pago no está configurado.');

  const { preApproval } = mp.get();

  const body = {
    reason: `Gestiona Business - Plan ${planName}`,
    external_reference: `business_${businessId}_plan_${planId}`,
    payer_email: payerEmail,
    auto_recurring: {
      frequency: 1,
      frequency_type: 'months',
      transaction_amount: Number(amount),
      currency_id: 'MXN',
    },
    back_url: backUrl || `${env.appUrl}/pages/owner/subscription.html`,
    status: 'pending',
  };

  const result = await preApproval.create({ body });
  logger.info(`Suscripción MP creada para business ${businessId} → ${result.id}`);
  return result;
}

async function getPreapproval(id) {
  if (!mp.isConfigured()) throw new Error('Mercado Pago no está configurado.');
  const { preApproval } = mp.get();
  return await preApproval.get({ id });
}

async function cancelPreapproval(id) {
  if (!mp.isConfigured()) throw new Error('Mercado Pago no está configurado.');
  const { preApproval } = mp.get();
  return await preApproval.update({ id, body: { status: 'canceled' } });
}

async function pausePreapproval(id) {
  if (!mp.isConfigured()) throw new Error('Mercado Pago no está configurado.');
  const { preApproval } = mp.get();
  return await preApproval.update({ id, body: { status: 'paused' } });
}

async function resumePreapproval(id) {
  if (!mp.isConfigured()) throw new Error('Mercado Pago no está configurado.');
  const { preApproval } = mp.get();
  return await preApproval.update({ id, body: { status: 'authorized' } });
}

async function getPayment(id) {
  if (!mp.isConfigured()) throw new Error('Mercado Pago no está configurado.');
  const { payment } = mp.get();
  return await payment.get({ id });
}

module.exports = {
  saveAccessToken,
  getAccessToken,
  savePublicKey,
  getPublicKey,
  createPreapprovalPlan,
  createPreapproval,
  getPreapproval,
  cancelPreapproval,
  pausePreapproval,
  resumePreapproval,
  getPayment,
};