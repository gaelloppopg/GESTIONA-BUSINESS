'use strict';

const { query } = require('../config/database');

async function nextFolio(businessId) {
  const rows = await query(
    `SELECT COUNT(*) AS total FROM sales WHERE business_id = ?`,
    [businessId]
  );
  const n = Number(rows[0].total) + 1;
  return `V-${String(n).padStart(6, '0')}`;
}

async function findById(id, conn = null) {
  const runner = conn ? conn.execute.bind(conn) : query;
  const rows = await runner(
    `SELECT s.*, 
            u.first_name AS seller_first_name, u.last_name AS seller_last_name,
            b.name AS branch_name
     FROM sales s
     JOIN users u ON u.id = s.user_id
     JOIN branches b ON b.id = s.branch_id
     WHERE s.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findItems(saleId) {
  return query(
    `SELECT si.*, p.sku 
     FROM sale_items si
     JOIN products p ON p.id = si.product_id
     WHERE si.sale_id = ?`,
    [saleId]
  );
}

async function findPayments(saleId) {
  return query(`SELECT * FROM sale_payments WHERE sale_id = ?`, [saleId]);
}

async function listByBusiness(businessId, { branchId, from, to, limit = 50, offset = 0 } = {}) {
  const conditions = ['s.business_id = ?'];
  const params = [businessId];

  if (branchId) {
    conditions.push('s.branch_id = ?');
    params.push(branchId);
  }
  if (from) {
    conditions.push('s.sold_at >= ?');
    params.push(from);
  }
  if (to) {
    conditions.push('s.sold_at <= ?');
    params.push(to);
  }

  const where = conditions.join(' AND ');

  const rows = await query(
    `SELECT s.id, s.folio, s.total, s.status, s.sold_at,
            u.first_name AS seller_first_name, u.last_name AS seller_last_name,
            b.name AS branch_name
     FROM sales s
     JOIN users u ON u.id = s.user_id
     JOIN branches b ON b.id = s.branch_id
     WHERE ${where}
     ORDER BY s.sold_at DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const countRows = await query(
    `SELECT COUNT(*) AS total FROM sales s WHERE ${where}`,
    params
  );

  return { rows, total: Number(countRows[0].total) };
}

module.exports = { nextFolio, findById, findItems, findPayments, listByBusiness };