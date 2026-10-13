'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();
router.use(requireAuth);

// Listar empleados con su estado de actividad
router.get('/', requirePermission('employees.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;

    const rows = await query(
      `SELECT 
        u.id, u.first_name, u.last_name, u.email, u.phone, u.status,
        u.last_login_at, u.last_activity_at, u.avatar_url,
        r.code AS role_code, r.name AS role_name,
        b.id AS branch_id, b.name AS branch_name,
        e.position, e.employee_code, e.hire_date
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN branches b ON b.id = u.branch_id
       LEFT JOIN employees e ON e.user_id = u.id
       WHERE u.business_id = ? AND u.deleted_at IS NULL
       ORDER BY 
         CASE r.code WHEN 'owner' THEN 1 WHEN 'admin' THEN 2 WHEN 'manager' THEN 3 WHEN 'employee' THEN 4 ELSE 5 END,
         u.first_name ASC`,
      [business_id]
    );

    // Enriquecer con estado de presencia (calculado)
    const now = Date.now();
    const enriched = rows.map((u) => {
      let presence = 'offline';
      if (u.last_activity_at) {
        const diff = (now - new Date(u.last_activity_at).getTime()) / 1000;
        if (diff < 300) presence = 'online';      // < 5 min
        else if (diff < 1800) presence = 'idle';  // < 30 min
      }
      return { ...u, presence };
    });

    return ok(res, enriched, 'Empleados');
  } catch (err) { next(err); }
});

// Detalle de un empleado
router.get('/:id', requirePermission('employees.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT 
        u.id, u.first_name, u.last_name, u.email, u.phone, u.status,
        u.last_login_at, u.last_activity_at,
        r.code AS role_code, r.name AS role_name,
        b.name AS branch_name,
        e.position, e.employee_code, e.hire_date, e.salary, e.salary_period
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN branches b ON b.id = u.branch_id
       LEFT JOIN employees e ON e.user_id = u.id
       WHERE u.id = ? AND u.business_id = ? AND u.deleted_at IS NULL`,
      [req.params.id, business_id]
    );
    if (!rows[0]) return res.status(404).json({ ok: false, message: 'Empleado no encontrado.' });

    // Ventas del empleado (últimos 30 días)
    const salesRows = await query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS total
       FROM sales
       WHERE business_id = ? AND user_id = ? AND status = 'completed'
         AND sold_at >= NOW() - INTERVAL 30 DAY`,
      [business_id, req.params.id]
    );

    return ok(res, {
      ...rows[0],
      stats: {
        sales_last_30d: Number(salesRows[0].count),
        sales_amount_30d: +Number(salesRows[0].total).toFixed(2),
      },
    }, 'Empleado');
  } catch (err) { next(err); }
});

module.exports = router;