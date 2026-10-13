'use strict';

const saleService = require('../services/sale.service');
const { ok, created } = require('../utils/response');

async function create(req, res, next) {
  try {
    const { id: userId, business_id: businessId } = req.user;
    const body = req.body;

    const result = await saleService.createSale(
      {
        businessId,
        branchId: body.branch_id,
        userId,
        customerId: body.customer_id || null,
        items: body.items,
        payments: body.payments,
        discount: body.discount || 0,
        notes: body.notes || null,
      },
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        userName: req.user.role_code,
      }
    );
    return created(res, result, 'Venta registrada.');
  } catch (err) {
    next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const { id: userId, business_id: businessId } = req.user;
    const saleId = Number(req.params.id);
    const { reason } = req.body;

    const result = await saleService.cancelSale(
      { saleId, businessId, userId, reason },
      { ip: req.ip, userAgent: req.headers['user-agent'] }
    );
    return ok(res, result, 'Venta cancelada.');
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const saleId = Number(req.params.id);
    const sale = await saleService.getSale(saleId, businessId);
    return ok(res, sale, 'Venta.');
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const result = await saleService.listSales(businessId, {
      branchId: req.query.branch_id ? Number(req.query.branch_id) : undefined,
      from: req.query.from || undefined,
      to: req.query.to || undefined,
      limit: req.query.limit ? Number(req.query.limit) : 50,
      offset: req.query.offset ? Number(req.query.offset) : 0,
    });
    return ok(res, result.rows, 'Ventas', { total: result.total });
  } catch (err) {
    next(err);
  }
}

async function productsAvailable(req, res, next) {
  try {
    const { business_id: businessId } = req.user;
    const branchId = Number(req.query.branch_id || req.user.branch_id);
    const inventoryService = require('../services/inventory.service');
    const list = await inventoryService.listProductsWithStock(businessId, branchId);
    return ok(res, list, 'Productos disponibles');
  } catch (err) { next(err); }
}

module.exports = { create, cancel, getOne, list, productsAvailable  };