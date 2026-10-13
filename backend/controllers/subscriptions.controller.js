'use strict';

const subService = require('../services/subscription.service');
const { ok, created } = require('../utils/response');

async function listPlans(req, res, next) {
  try {
    const plans = await subService.listPlans();
    return ok(res, plans, 'Planes disponibles.');
  } catch (err) { next(err); }
}

async function current(req, res, next) {
  try {
    const { business_id } = req.user;
    const sub = await subService.getCurrent(business_id);
    return ok(res, sub, 'Suscripción actual.');
  } catch (err) { next(err); }
}

async function checkout(req, res, next) {
  try {
    const { business_id, email } = req.user;
    const { plan_code } = req.body;
    const result = await subService.startCheckout({
      businessId: business_id,
      planCode: plan_code,
      payerEmail: email,
    });
    return created(res, result, 'Suscripción iniciada.');
  } catch (err) { next(err); }
}

async function cancelSubscription(req, res, next) {
  try {
    const { business_id } = req.user;
    const result = await subService.cancel(business_id);
    return ok(res, result, 'Suscripción cancelada.');
  } catch (err) { next(err); }
}

module.exports = { listPlans, current, checkout, cancelSubscription };