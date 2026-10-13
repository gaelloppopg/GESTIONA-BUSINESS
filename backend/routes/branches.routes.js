'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok, created } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { checkPlanLimit } = require('../middleware/plan.middleware');

const router = Router();
router.use(requireAuth);

// ─────────────────────────────────────────────
// Listar sucursales
// ─────────────────────────────────────────────
router.get('/', requirePermission('branches.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT b.*, 
              u.first_name AS manager_first_name, u.last_name AS manager_last_name
       FROM branches b
       LEFT JOIN users u ON u.id = b.manager_user_id
       WHERE b.business_id = ? AND b.deleted_at IS NULL
       ORDER BY b.name ASC`,
      [business_id]
    );
    return ok(res, rows, 'Sucursales');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Obtener una
// ─────────────────────────────────────────────
router.get('/:id', requirePermission('branches.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT * FROM branches WHERE id = ? AND business_id = ? AND deleted_at IS NULL`,
      [req.params.id, business_id]
    );
    if (!rows[0]) {
      return res.status(404).json({ ok: false, message: 'Sucursal no encontrada.' });
    }
    return ok(res, rows[0], 'Sucursal');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Crear (con límite de plan)
// ─────────────────────────────────────────────
router.post(
  '/',
  requirePermission('branches.create'),
  checkPlanLimit('branches'),
  async (req, res, next) => {
    try {
      const { business_id } = req.user;
      const {
        name, code, address, city, state, phone, email,
        manager_user_id = null, opened_at = null,
      } = req.body;

      if (!name) {
        return res.status(400).json({ ok: false, message: 'El nombre es requerido.' });
      }

      const result = await query(
        `INSERT INTO branches
          (business_id, name, code, address, city, state, phone, email,
           manager_user_id, opened_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [business_id, name, code || null, address || null, city || null,
         state || null, phone || null, email || null, manager_user_id, opened_at]
      );

      const branch = await query(`SELECT * FROM branches WHERE id = ?`, [result.insertId]);
      return created(res, branch[0], 'Sucursal creada.');
    } catch (err) { next(err); }
  }
);

// ─────────────────────────────────────────────
// Actualizar
// ─────────────────────────────────────────────
router.put('/:id', requirePermission('branches.edit'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const {
      name, code, address, city, state, phone, email,
      manager_user_id, status, opened_at,
    } = req.body;

    await query(
      `UPDATE branches SET
        name = COALESCE(?, name),
        code = COALESCE(?, code),
        address = COALESCE(?, address),
        city = COALESCE(?, city),
        state = COALESCE(?, state),
        phone = COALESCE(?, phone),
        email = COALESCE(?, email),
        manager_user_id = COALESCE(?, manager_user_id),
        status = COALESCE(?, status),
        opened_at = COALESCE(?, opened_at),
        updated_at = NOW()
       WHERE id = ? AND business_id = ?`,
      [name, code, address, city, state, phone, email,
       manager_user_id, status, opened_at, req.params.id, business_id]
    );

    const updated = await query(`SELECT * FROM branches WHERE id = ?`, [req.params.id]);
    return ok(res, updated[0], 'Sucursal actualizada.');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Eliminar (soft delete)
// ─────────────────────────────────────────────
router.delete('/:id', requirePermission('branches.delete'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    await query(
      `UPDATE branches SET deleted_at = NOW() WHERE id = ? AND business_id = ?`,
      [req.params.id, business_id]
    );
    return ok(res, null, 'Sucursal eliminada.');
  } catch (err) { next(err); }
});

module.exports = router;