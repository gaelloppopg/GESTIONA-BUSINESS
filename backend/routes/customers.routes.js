'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok, created } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();
router.use(requireAuth);

// Listar
router.get('/', requirePermission('customers.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const q = req.query.q || '';
    const limit = Number(req.query.limit) || 100;
    const offset = Number(req.query.offset) || 0;

    const rows = await query(
      `SELECT * FROM customers
       WHERE business_id = ? AND deleted_at IS NULL
       ${q ? 'AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)' : ''}
       ORDER BY name ASC
       LIMIT ? OFFSET ?`,
      q
        ? [business_id, `%${q}%`, `%${q}%`, `%${q}%`, limit, offset]
        : [business_id, limit, offset]
    );

    const total = await query(
      `SELECT COUNT(*) AS total FROM customers
       WHERE business_id = ? AND deleted_at IS NULL
       ${q ? 'AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)' : ''}`,
      q
        ? [business_id, `%${q}%`, `%${q}%`, `%${q}%`]
        : [business_id]
    );

    return ok(res, rows, 'Clientes', { total: Number(total[0].total) });
  } catch (err) { next(err); }
});

// Obtener uno
router.get('/:id', requirePermission('customers.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT * FROM customers WHERE id = ? AND business_id = ? AND deleted_at IS NULL`,
      [req.params.id, business_id]
    );
    if (!rows[0]) return res.status(404).json({ ok: false, message: 'Cliente no encontrado.' });
    return ok(res, rows[0], 'Cliente');
  } catch (err) { next(err); }
});

// Crear
router.post('/', requirePermission('customers.create'), async (req, res, next) => {
  try {
    const { business_id, id: userId } = req.user;
    const {
      name, tax_id, email, phone, address, city, state, postal_code,
      notes, credit_limit = 0,
    } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ ok: false, message: 'El nombre es requerido.' });
    }

    const result = await query(
      `INSERT INTO customers
        (business_id, name, tax_id, email, phone, address, city, state, postal_code,
         notes, credit_limit, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      [business_id, name.trim(), tax_id || null, email || null, phone || null,
       address || null, city || null, state || null, postal_code || null,
       notes || null, credit_limit, userId]
    );

    const customer = await query(`SELECT * FROM customers WHERE id = ?`, [result.insertId]);
    return created(res, customer[0], 'Cliente creado.');
  } catch (err) { next(err); }
});

// Actualizar
router.put('/:id', requirePermission('customers.edit'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const { name, tax_id, email, phone, address, city, state, postal_code, notes, credit_limit, status } = req.body;

    await query(
      `UPDATE customers SET
        name = COALESCE(?, name),
        tax_id = COALESCE(?, tax_id),
        email = COALESCE(?, email),
        phone = COALESCE(?, phone),
        address = COALESCE(?, address),
        city = COALESCE(?, city),
        state = COALESCE(?, state),
        postal_code = COALESCE(?, postal_code),
        notes = COALESCE(?, notes),
        credit_limit = COALESCE(?, credit_limit),
        status = COALESCE(?, status),
        updated_at = NOW()
       WHERE id = ? AND business_id = ?`,
      [name, tax_id, email, phone, address, city, state, postal_code, notes,
       credit_limit, status, req.params.id, business_id]
    );

    const updated = await query(`SELECT * FROM customers WHERE id = ?`, [req.params.id]);
    return ok(res, updated[0], 'Cliente actualizado.');
  } catch (err) { next(err); }
});

// Eliminar
router.delete('/:id', requirePermission('customers.delete'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    await query(
      `UPDATE customers SET deleted_at = NOW() WHERE id = ? AND business_id = ?`,
      [req.params.id, business_id]
    );
    return ok(res, null, 'Cliente eliminado.');
  } catch (err) { next(err); }
});

module.exports = router;