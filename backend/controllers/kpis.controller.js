'use strict';

const kpiService = require('../services/kpi.service');
const { ok } = require('../utils/response');

async function dashboard(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;
    const data = await kpiService.getDashboard(businessId, { branchId });
    return ok(res, data, 'Dashboard');
  } catch (err) { next(err); }
}

async function salesChart(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;
    const days = req.query.days ? Number(req.query.days) : 30;
    const data = await kpiService.getSalesChart(businessId, { branchId, days });
    return ok(res, data, 'Serie de ventas');
  } catch (err) { next(err); }
}

async function topProducts(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const days = req.query.days ? Number(req.query.days) : 30;
    const data = await kpiService.getTopProducts(businessId, { branchId, limit, days });
    return ok(res, data, 'Top productos');
  } catch (err) { next(err); }
}

async function branchesComparison(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const days = req.query.days ? Number(req.query.days) : 30;
    const data = await kpiService.getBranchesComparison(businessId, { days });
    return ok(res, data, 'Comparativa de sucursales');
  } catch (err) { next(err); }
}

async function lowStock(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const data = await kpiService.getLowStock(businessId, { branchId, limit });
    return ok(res, data, 'Stock bajo');
  } catch (err) { next(err); }
}

async function recentActivity(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const data = await kpiService.getRecentActivity(businessId, { limit });
    return ok(res, data, 'Actividad reciente');
  } catch (err) { next(err); }
}

async function paymentMethods(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const days = req.query.days ? Number(req.query.days) : 30;
    const data = await kpiService.getPaymentMethods(businessId, { days });
    return ok(res, data, 'Métodos de pago');
  } catch (err) { next(err); }
}

module.exports = {
  dashboard,
  salesChart,
  topProducts,
  branchesComparison,
  lowStock,
  recentActivity,
  paymentMethods,
};