'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();
router.use(requireAuth);

function parseRange(req) {
  const from = req.query.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const to = req.query.to || new Date().toISOString().slice(0, 10);
  return { from: from + ' 00:00:00', to: to + ' 23:59:59' };
}

// Reporte: ventas
router.get('/sales', requirePermission('reports.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const { from, to } = parseRange(req);
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;

    const params = [business_id, from, to];
    let branchFilter = '';
    if (branchId) { branchFilter = 'AND s.branch_id = ?'; params.push(branchId); }

    const rows = await query(
      `SELECT 
        DATE(s.sold_at) AS date,
        COUNT(*) AS sales_count,
        SUM(s.subtotal) AS subtotal,
        SUM(s.discount) AS discount,
        SUM(s.tax) AS tax,
        SUM(s.total) AS total
       FROM sales s
       WHERE s.business_id = ? AND s.status = 'completed'
         AND s.sold_at BETWEEN ? AND ?
         ${branchFilter}
       GROUP BY DATE(s.sold_at)
       ORDER BY date DESC`,
      params
    );

    const totals = await query(
      `SELECT 
        COUNT(*) AS total_sales,
        COALESCE(SUM(total), 0) AS total_revenue,
        COALESCE(AVG(total), 0) AS avg_ticket
       FROM sales s
       WHERE s.business_id = ? AND s.status = 'completed'
         AND s.sold_at BETWEEN ? AND ?
         ${branchFilter}`,
      params
    );

    return ok(res, {
      period: { from, to },
      summary: {
        total_sales: Number(totals[0].total_sales),
        total_revenue: +Number(totals[0].total_revenue).toFixed(2),
        avg_ticket: +Number(totals[0].avg_ticket).toFixed(2),
      },
      daily: rows.map((r) => ({
        date: r.date,
        sales_count: Number(r.sales_count),
        subtotal: +Number(r.subtotal).toFixed(2),
        discount: +Number(r.discount).toFixed(2),
        tax: +Number(r.tax).toFixed(2),
        total: +Number(r.total).toFixed(2),
      })),
    }, 'Reporte de ventas');
  } catch (err) { next(err); }
});

// Reporte: gastos
router.get('/expenses', requirePermission('reports.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const { from, to } = parseRange(req);

    const rows = await query(
      `SELECT 
        COALESCE(ec.name, 'Sin categoría') AS category,
        COUNT(*) AS count,
        SUM(e.amount) AS total
       FROM expenses e
       LEFT JOIN expense_categories ec ON ec.id = e.category_id
       WHERE e.business_id = ? AND e.status = 'active'
         AND e.expense_date BETWEEN ? AND ?
       GROUP BY ec.name
       ORDER BY total DESC`,
      [business_id, from.slice(0, 10), to.slice(0, 10)]
    );

    const totals = await query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM expenses
       WHERE business_id = ? AND status = 'active'
         AND expense_date BETWEEN ? AND ?`,
      [business_id, from.slice(0, 10), to.slice(0, 10)]
    );

    return ok(res, {
      period: { from, to },
      summary: { total: +Number(totals[0].total).toFixed(2) },
      by_category: rows.map((r) => ({
        category: r.category,
        count: Number(r.count),
        total: +Number(r.total).toFixed(2),
      })),
    }, 'Reporte de gastos');
  } catch (err) { next(err); }
});

// Reporte: utilidad (P&L simplificado)
router.get('/profit', requirePermission('reports.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const { from, to } = parseRange(req);

    const revenue = await query(
      `SELECT COALESCE(SUM(total), 0) AS total
       FROM sales WHERE business_id = ? AND status = 'completed'
         AND sold_at BETWEEN ? AND ?`,
      [business_id, from, to]
    );

    const cogs = await query(
      `SELECT COALESCE(SUM(si.unit_cost * si.quantity), 0) AS total
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE s.business_id = ? AND s.status = 'completed'
         AND s.sold_at BETWEEN ? AND ?`,
      [business_id, from, to]
    );

    const expenses = await query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM expenses WHERE business_id = ? AND status = 'active'
         AND expense_date BETWEEN ? AND ?`,
      [business_id, from.slice(0, 10), to.slice(0, 10)]
    );

    const rev = Number(revenue[0].total);
    const cost = Number(cogs[0].total);
    const exp = Number(expenses[0].total);
    const profit = rev - cost - exp;
    const margin = rev > 0 ? (profit / rev) * 100 : 0;

    return ok(res, {
      period: { from, to },
      revenue: +rev.toFixed(2),
      cogs: +cost.toFixed(2),
      gross_profit: +(rev - cost).toFixed(2),
      expenses: +exp.toFixed(2),
      net_profit: +profit.toFixed(2),
      margin_pct: +margin.toFixed(2),
    }, 'Reporte de utilidad');
  } catch (err) { next(err); }
});

// Reporte: inventario valorizado
router.get('/inventory-value', requirePermission('reports.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT 
        b.name AS branch_name,
        COUNT(DISTINCT i.product_id) AS products,
        SUM(i.quantity) AS total_units,
        SUM(i.quantity * p.cost) AS total_cost,
        SUM(i.quantity * p.price) AS total_retail
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       JOIN branches b ON b.id = i.branch_id
       WHERE i.business_id = ? AND p.deleted_at IS NULL
       GROUP BY b.id, b.name
       ORDER BY total_cost DESC`,
      [business_id]
    );

    const totals = rows.reduce((acc, r) => ({
      products: acc.products + Number(r.products),
      units: acc.units + Number(r.total_units),
      cost: acc.cost + Number(r.total_cost),
      retail: acc.retail + Number(r.total_retail),
    }), { products: 0, units: 0, cost: 0, retail: 0 });

    return ok(res, {
      summary: {
        total_products: totals.products,
        total_units: totals.units,
        total_cost: +totals.cost.toFixed(2),
        total_retail: +totals.retail.toFixed(2),
        potential_profit: +(totals.retail - totals.cost).toFixed(2),
      },
      by_branch: rows.map((r) => ({
        branch_name: r.branch_name,
        products: Number(r.products),
        units: Number(r.total_units),
        cost: +Number(r.total_cost).toFixed(2),
        retail: +Number(r.total_retail).toFixed(2),
      })),
    }, 'Inventario valorizado');
  } catch (err) { next(err); }
});

// Reporte: top productos
router.get('/top-products', requirePermission('reports.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const { from, to } = parseRange(req);
    const limit = Number(req.query.limit) || 20;

    const rows = await query(
      `SELECT 
        si.product_id, si.product_name,
        SUM(si.quantity) AS units,
        SUM(si.line_total) AS revenue,
        SUM(si.unit_cost * si.quantity) AS cost,
        SUM(si.line_total - si.unit_cost * si.quantity) AS profit
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE s.business_id = ? AND s.status = 'completed'
         AND s.sold_at BETWEEN ? AND ?
       GROUP BY si.product_id, si.product_name
       ORDER BY revenue DESC
       LIMIT ?`,
      [business_id, from, to, limit]
    );

    return ok(res, rows.map((r) => ({
      product_id: r.product_id,
      product_name: r.product_name,
      units: Number(r.units),
      revenue: +Number(r.revenue).toFixed(2),
      cost: +Number(r.cost).toFixed(2),
      profit: +Number(r.profit).toFixed(2),
    })), 'Top productos');
  } catch (err) { next(err); }
});

module.exports = router;