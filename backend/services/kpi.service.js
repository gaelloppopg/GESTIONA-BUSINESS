'use strict';

const { query } = require('../config/database');

// ══════════════════════════════════════════════════════════════
// Helper: rango de fechas
// ══════════════════════════════════════════════════════════════
function todayRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  return { start, end };
}

function monthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  return { start, end };
}

function lastMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
  return { start, end };
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ══════════════════════════════════════════════════════════════
// 1. DASHBOARD GENERAL
// ══════════════════════════════════════════════════════════════
async function getDashboard(businessId, { branchId = null } = {}) {
  const t = todayRange();
  const m = monthRange();
  const lm = lastMonthRange();

  const branchFilter = branchId ? 'AND branch_id = ?' : '';
  const branchParam = branchId ? [branchId] : [];

  // ── Ventas hoy ──
  const salesToday = await query(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS total
     FROM sales
     WHERE business_id = ? AND status = 'completed' ${branchFilter}
       AND sold_at BETWEEN ? AND ?`,
    [businessId, ...branchParam, t.start, t.end]
  );

  // ── Ventas del mes ──
  const salesMonth = await query(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS total
     FROM sales
     WHERE business_id = ? AND status = 'completed' ${branchFilter}
       AND sold_at BETWEEN ? AND ?`,
    [businessId, ...branchParam, m.start, m.end]
  );

  // ── Ventas mes anterior (para comparativa) ──
  const salesLastMonth = await query(
    `SELECT COALESCE(SUM(total), 0) AS total
     FROM sales
     WHERE business_id = ? AND status = 'completed' ${branchFilter}
       AND sold_at BETWEEN ? AND ?`,
    [businessId, ...branchParam, lm.start, lm.end]
  );

  // ── Gastos del mes ──
  const expensesMonth = await query(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM expenses
     WHERE business_id = ? AND status = 'active' ${branchId ? 'AND branch_id = ?' : ''}
       AND expense_date BETWEEN ? AND ?`,
    [businessId, ...branchParam, m.start, m.end]
  );

  // ── Utilidad estimada del mes ──
  // costo real = sum(unit_cost * quantity) de los items del mes
  const cogsMonth = await query(
    `SELECT COALESCE(SUM(si.unit_cost * si.quantity), 0) AS total
     FROM sale_items si
     JOIN sales s ON s.id = si.sale_id
     WHERE s.business_id = ? AND s.status = 'completed' ${branchId ? 'AND s.branch_id = ?' : ''}
       AND s.sold_at BETWEEN ? AND ?`,
    [businessId, ...branchParam, m.start, m.end]
  );

  // ── Productos con stock bajo ──
  const lowStock = await query(
    `SELECT COUNT(*) AS count
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     WHERE i.business_id = ? ${branchId ? 'AND i.branch_id = ?' : ''}
       AND p.status = 'active'
       AND p.track_stock = 1
       AND i.quantity <= p.min_stock`,
    [businessId, ...branchParam]
  );

  // ── Valor del inventario (a costo) ──
  const inventoryValue = await query(
    `SELECT COALESCE(SUM(i.quantity * p.cost), 0) AS total
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     WHERE i.business_id = ? ${branchId ? 'AND i.branch_id = ?' : ''}
       AND p.deleted_at IS NULL`,
    [businessId, ...branchParam]
  );

  // ── Empleados activos ──
  const employees = await query(
    `SELECT COUNT(*) AS count FROM users
     WHERE business_id = ? AND status = 'active' AND deleted_at IS NULL
       ${branchId ? 'AND branch_id = ?' : ''}`,
    [businessId, ...branchParam]
  );

  // ── Incidencias abiertas ──
  const incidentsOpen = await query(
    `SELECT COUNT(*) AS count FROM incidents
     WHERE business_id = ? AND status IN ('open','in_review')
       ${branchId ? 'AND branch_id = ?' : ''}`,
    [businessId, ...branchParam]
  );

  // ── Tareas pendientes ──
  const tasksPending = await query(
    `SELECT COUNT(*) AS count FROM tasks
     WHERE business_id = ? AND status IN ('pending','in_progress')
       ${branchId ? 'AND branch_id = ?' : ''}`,
    [businessId, ...branchParam]
  );

  // ── Caja abierta ──
  const openCash = await query(
    `SELECT id, opening_amount, total_sales, opened_at
     FROM cash_sessions
     WHERE business_id = ? AND status = 'open' ${branchFilter}
     ORDER BY id DESC LIMIT 1`,
    [businessId, ...branchParam]
  );

  // ── Cálculos ──
  const monthTotal = Number(salesMonth[0].total);
  const lastMonthTotal = Number(salesLastMonth[0].total);
  const growthPct = lastMonthTotal > 0
    ? +(((monthTotal - lastMonthTotal) / lastMonthTotal) * 100).toFixed(2)
    : null;

  const cogs = Number(cogsMonth[0].total);
  const expenses = Number(expensesMonth[0].total);
  const estimatedProfit = +(monthTotal - cogs - expenses).toFixed(2);

  return {
    sales: {
      today: {
        count: Number(salesToday[0].count),
        total: +Number(salesToday[0].total).toFixed(2),
      },
      month: {
        count: Number(salesMonth[0].count),
        total: +monthTotal.toFixed(2),
      },
      last_month: {
        total: +lastMonthTotal.toFixed(2),
      },
      growth_pct: growthPct,
    },
    finance: {
      revenue_month: +monthTotal.toFixed(2),
      cogs_month: +cogs.toFixed(2),
      expenses_month: +expenses.toFixed(2),
      estimated_profit_month: estimatedProfit,
      margin_pct: monthTotal > 0 ? +(((estimatedProfit / monthTotal) * 100).toFixed(2)) : 0,
    },
    inventory: {
      low_stock_count: Number(lowStock[0].count),
      total_value: +Number(inventoryValue[0].total).toFixed(2),
    },
    operations: {
      employees_active: Number(employees[0].count),
      incidents_open: Number(incidentsOpen[0].count),
      tasks_pending: Number(tasksPending[0].count),
    },
    cash: openCash[0]
      ? {
          session_id: openCash[0].id,
          opening_amount: +Number(openCash[0].opening_amount).toFixed(2),
          total_sales: +Number(openCash[0].total_sales).toFixed(2),
          opened_at: openCash[0].opened_at,
          status: 'open',
        }
      : { status: 'closed' },
    generated_at: new Date().toISOString(),
  };
}

// ══════════════════════════════════════════════════════════════
// 2. GRÁFICA DE VENTAS POR DÍA
// ══════════════════════════════════════════════════════════════
async function getSalesChart(businessId, { branchId = null, days = 30 } = {}) {
  const start = daysAgo(days - 1);
  const branchFilter = branchId ? 'AND branch_id = ?' : '';
  const branchParam = branchId ? [branchId] : [];

  const rows = await query(
    `SELECT DATE(sold_at) AS date, COUNT(*) AS count, COALESCE(SUM(total), 0) AS total
     FROM sales
     WHERE business_id = ? AND status = 'completed' ${branchFilter}
       AND sold_at >= ?
     GROUP BY DATE(sold_at)
     ORDER BY date ASC`,
    [businessId, ...branchParam, start]
  );

  return rows.map((r) => ({
    date: r.date,
    count: Number(r.count),
    total: +Number(r.total).toFixed(2),
  }));
}

// ══════════════════════════════════════════════════════════════
// 3. TOP PRODUCTOS
// ══════════════════════════════════════════════════════════════
async function getTopProducts(businessId, { branchId = null, limit = 10, days = 30 } = {}) {
  const start = daysAgo(days - 1);
  const branchFilter = branchId ? 'AND s.branch_id = ?' : '';
  const branchParam = branchId ? [branchId] : [];

  const rows = await query(
    `SELECT 
       si.product_id,
       si.product_name,
       SUM(si.quantity) AS units_sold,
       SUM(si.line_total) AS revenue,
       SUM(si.unit_cost * si.quantity) AS cost,
       SUM(si.line_total - si.unit_cost * si.quantity) AS profit
     FROM sale_items si
     JOIN sales s ON s.id = si.sale_id
     WHERE s.business_id = ? AND s.status = 'completed' ${branchFilter}
       AND s.sold_at >= ?
     GROUP BY si.product_id, si.product_name
     ORDER BY units_sold DESC
     LIMIT ?`,
    [businessId, ...branchParam, start, Number(limit)]
  );

  return rows.map((r) => ({
    product_id: r.product_id,
    product_name: r.product_name,
    units_sold: Number(r.units_sold),
    revenue: +Number(r.revenue).toFixed(2),
    cost: +Number(r.cost).toFixed(2),
    profit: +Number(r.profit).toFixed(2),
  }));
}

// ══════════════════════════════════════════════════════════════
// 4. COMPARATIVA ENTRE SUCURSALES
// ══════════════════════════════════════════════════════════════
async function getBranchesComparison(businessId, { days = 30 } = {}) {
  const start = daysAgo(days - 1);

  const rows = await query(
    `SELECT 
       b.id AS branch_id,
       b.name AS branch_name,
       b.code AS branch_code,
       COALESCE(s.sales_count, 0) AS sales_count,
       COALESCE(s.sales_total, 0) AS sales_total,
       COALESCE(e.expenses_total, 0) AS expenses_total,
       COALESCE(s.sales_total, 0) - COALESCE(e.expenses_total, 0) AS estimated_profit
     FROM branches b
     LEFT JOIN (
       SELECT branch_id, COUNT(*) AS sales_count, SUM(total) AS sales_total
       FROM sales
       WHERE business_id = ? AND status = 'completed' AND sold_at >= ?
       GROUP BY branch_id
     ) s ON s.branch_id = b.id
     LEFT JOIN (
       SELECT branch_id, SUM(amount) AS expenses_total
       FROM expenses
       WHERE business_id = ? AND status = 'active' AND expense_date >= ?
       GROUP BY branch_id
     ) e ON e.branch_id = b.id
     WHERE b.business_id = ? AND b.deleted_at IS NULL
     ORDER BY sales_total DESC`,
    [businessId, start, businessId, start, businessId]
  );

  return rows.map((r) => ({
    branch_id: r.branch_id,
    branch_name: r.branch_name,
    branch_code: r.branch_code,
    sales_count: Number(r.sales_count),
    sales_total: +Number(r.sales_total).toFixed(2),
    expenses_total: +Number(r.expenses_total).toFixed(2),
    estimated_profit: +Number(r.estimated_profit).toFixed(2),
  }));
}

// ══════════════════════════════════════════════════════════════
// 5. PRODUCTOS CON STOCK BAJO
// ══════════════════════════════════════════════════════════════
async function getLowStock(businessId, { branchId = null, limit = 50 } = {}) {
  const branchFilter = branchId ? 'AND i.branch_id = ?' : '';
  const branchParam = branchId ? [branchId] : [];

  const rows = await query(
    `SELECT 
       i.branch_id,
       b.name AS branch_name,
       i.product_id,
       p.sku, p.name AS product_name,
       i.quantity,
       p.min_stock,
       p.unit,
       p.cost, p.price
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN branches b ON b.id = i.branch_id
     WHERE i.business_id = ? ${branchFilter}
       AND p.status = 'active' AND p.track_stock = 1
       AND i.quantity <= p.min_stock
     ORDER BY (i.quantity / NULLIF(p.min_stock, 0)) ASC
     LIMIT ?`,
    [businessId, ...branchParam, Number(limit)]
  );

  return rows.map((r) => ({
    branch_id: r.branch_id,
    branch_name: r.branch_name,
    product_id: r.product_id,
    sku: r.sku,
    product_name: r.product_name,
    quantity: +Number(r.quantity).toFixed(3),
    min_stock: +Number(r.min_stock).toFixed(3),
    unit: r.unit,
    deficit: +(Number(r.min_stock) - Number(r.quantity)).toFixed(3),
  }));
}

// ══════════════════════════════════════════════════════════════
// 6. ACTIVIDAD RECIENTE
// ══════════════════════════════════════════════════════════════
async function getRecentActivity(businessId, { limit = 20 } = {}) {
  const rows = await query(
    `SELECT 
       al.id,
       al.action,
       al.entity_type,
       al.entity_id,
       al.message,
       al.status,
       al.created_at,
       u.first_name, u.last_name,
       b.name AS branch_name
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.user_id
     LEFT JOIN branches b ON b.id = al.branch_id
     WHERE al.business_id = ?
     ORDER BY al.created_at DESC
     LIMIT ?`,
    [businessId, Number(limit)]
  );

  return rows.map((r) => ({
    id: r.id,
    action: r.action,
    entity_type: r.entity_type,
    entity_id: r.entity_id,
    message: r.message,
    status: r.status,
    user: r.first_name ? `${r.first_name} ${r.last_name || ''}`.trim() : null,
    branch: r.branch_name,
    at: r.created_at,
  }));
}

// ══════════════════════════════════════════════════════════════
// 7. MÉTODOS DE PAGO (últimos 30 días)
// ══════════════════════════════════════════════════════════════
async function getPaymentMethods(businessId, { days = 30 } = {}) {
  const start = daysAgo(days - 1);

  const rows = await query(
    `SELECT sp.method, COUNT(*) AS count, SUM(sp.amount) AS total
     FROM sale_payments sp
     JOIN sales s ON s.id = sp.sale_id
     WHERE s.business_id = ? AND s.status = 'completed' AND s.sold_at >= ?
     GROUP BY sp.method
     ORDER BY total DESC`,
    [businessId, start]
  );

  return rows.map((r) => ({
    method: r.method,
    count: Number(r.count),
    total: +Number(r.total).toFixed(2),
  }));
}

module.exports = {
  getDashboard,
  getSalesChart,
  getTopProducts,
  getBranchesComparison,
  getLowStock,
  getRecentActivity,
  getPaymentMethods,
};