'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok, created } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const { checkPlanLimit } = require('../middleware/plan.middleware');
const { hashPassword } = require('../security/password');

const router = Router();
router.use(requireAuth);

// ─────────────────────────────────────────────
// Listar usuarios
// ─────────────────────────────────────────────
router.get('/', requirePermission('users.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.status,
              u.last_login_at, u.last_activity_at, u.branch_id,
              r.code AS role_code, r.name AS role_name,
              b.name AS branch_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN branches b ON b.id = u.branch_id
       WHERE u.business_id = ? AND u.deleted_at IS NULL
       ORDER BY u.first_name ASC`,
      [business_id]
    );
    return ok(res, rows, 'Usuarios');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Obtener uno
// ─────────────────────────────────────────────
router.get('/:id', requirePermission('users.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.status,
              u.branch_id, u.role_id, u.last_login_at, u.last_activity_at,
              r.code AS role_code, r.name AS role_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = ? AND u.business_id = ? AND u.deleted_at IS NULL`,
      [req.params.id, business_id]
    );
    if (!rows[0]) {
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado.' });
    }
    return ok(res, rows[0], 'Usuario');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Crear (con límite de plan)
// ─────────────────────────────────────────────
router.post(
  '/',
  requirePermission('users.create'),
  checkPlanLimit('users'),
  async (req, res, next) => {
    try {
      const { business_id } = req.user;
      const {
        first_name, last_name, email, phone,
        password, role_id, branch_id = null,
      } = req.body;

      if (!first_name || !email || !password || !role_id) {
        return res.status(400).json({
          ok: false,
          message: 'first_name, email, password y role_id son requeridos.',
        });
      }

      // Verificar que el email no exista
      const existing = await query(`SELECT id FROM users WHERE email = ? LIMIT 1`, [email]);
      if (existing[0]) {
        return res.status(409).json({ ok: false, message: 'El correo ya está registrado.' });
      }

      // Verificar que el rol pertenezca al negocio o sea un rol global (business_id NULL)
      const role = await query(
        `SELECT id FROM roles WHERE id = ? AND (business_id = ? OR business_id IS NULL)`,
        [role_id, business_id]
      );
      if (!role[0]) {
        return res.status(400).json({ ok: false, message: 'Rol inválido.' });
      }

      const hash = await hashPassword(password);

      const result = await query(
        `INSERT INTO users
          (business_id, branch_id, role_id, first_name, last_name, email, phone,
           password_hash, status, email_verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [business_id, branch_id, role_id, first_name, last_name || null,
         email, phone || null, hash]
      );

      const user = await query(
        `SELECT u.id, u.first_name, u.last_name, u.email, u.status,
                r.code AS role_code, r.name AS role_name
         FROM users u JOIN roles r ON r.id = u.role_id
         WHERE u.id = ?`,
        [result.insertId]
      );

      return created(res, user[0], 'Usuario creado.');
    } catch (err) { next(err); }
  }
);

// ─────────────────────────────────────────────
// Actualizar
// ─────────────────────────────────────────────
router.put('/:id', requirePermission('users.edit'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const { first_name, last_name, phone, role_id, branch_id, status } = req.body;

    await query(
      `UPDATE users SET
        first_name = COALESCE(?, first_name),
        last_name = COALESCE(?, last_name),
        phone = COALESCE(?, phone),
        role_id = COALESCE(?, role_id),
        branch_id = COALESCE(?, branch_id),
        status = COALESCE(?, status),
        updated_at = NOW()
       WHERE id = ? AND business_id = ?`,
      [first_name, last_name, phone, role_id, branch_id, status, req.params.id, business_id]
    );

    const updated = await query(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    return ok(res, updated[0], 'Usuario actualizado.');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Eliminar (soft delete)
// ─────────────────────────────────────────────
router.delete('/:id', requirePermission('users.delete'), async (req, res, next) => {
  try {
    const { business_id, id: currentUserId } = req.user;
    if (Number(req.params.id) === currentUserId) {
      return res.status(400).json({ ok: false, message: 'No puedes eliminar tu propio usuario.' });
    }
    await query(
      `UPDATE users SET deleted_at = NOW(), status = 'inactive'
       WHERE id = ? AND business_id = ?`,
      [req.params.id, business_id]
    );
    return ok(res, null, 'Usuario eliminado.');
  } catch (err) { next(err); }
});

module.exports = router;