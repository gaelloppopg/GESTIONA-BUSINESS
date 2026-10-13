'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('audit.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const limit = Number(req.query.limit) || 100;
    const offset = Number(req.query.offset) || 0;
    const action = req.query.action || '';
    const userId = req.query.user_id || '';
    const branchId = req.query.branch_id || '';
    const from = req.query.from || '';
    const to = req.query.to || '';
    const status = req.query.status || '';

    const where = ['al.business_id = ?'];
    const params = [business_id];

    if (action) { where.push('al.action LIKE ?'); params.push(`%${action}%`); }
    if (userId) { where.push('al.user_id = ?'); params.push(Number(userId)); }
    if (branchId) { where.push('al.branch_id = ?'); params.push(Number(branchId)); }
    if (status) { where.push('al.status = ?'); params.push(status); }
    if (from) { where.push('al.created_at >= ?'); params.push(from); }
    if (to) { where.push('al.created_at <= ?'); params.push(to + ' 23:59:59'); }

    const rows = await query(
      `SELECT 
        al.*,
        u.first_name, u.last_name, u.email,
        b.name AS branch_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       LEFT JOIN branches b ON b.id = al.branch_id
       WHERE ${where.join(' AND ')}
       ORDER BY al.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const total = await query(
      `SELECT COUNT(*) AS total FROM audit_logs al WHERE ${where.join(' AND ')}`,
      params
    );

    return ok(res, rows, 'Auditoría', { total: Number(total[0].total) });
  } catch (err) { next(err); }
});

// Acciones distintas (para filtros)
router.get('/actions', requirePermission('audit.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT DISTINCT action FROM audit_logs WHERE business_id = ? ORDER BY action ASC`,
      [business_id]
    );
    return ok(res, rows.map((r) => r.action), 'Acciones');
  } catch (err) { next(err); }
});

module.exports = router;