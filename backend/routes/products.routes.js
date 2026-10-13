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
// Listar productos
// ─────────────────────────────────────────────
router.get('/', requirePermission('products.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const limit = Number(req.query.limit) || 100;
    const offset = Number(req.query.offset) || 0;
    const search = req.query.q || '';

    const rows = await query(
      `SELECT p.*, pc.name AS category_name
       FROM products p
       LEFT JOIN product_categories pc ON pc.id = p.category_id
       WHERE p.business_id = ? AND p.deleted_at IS NULL
         ${search ? 'AND (p.name LIKE ? OR p.sku LIKE ?)' : ''}
       ORDER BY p.name ASC
       LIMIT ? OFFSET ?`,
      search
        ? [business_id, `%${search}%`, `%${search}%`, limit, offset]
        : [business_id, limit, offset]
    );

    const total = await query(
      `SELECT COUNT(*) AS total FROM products 
       WHERE business_id = ? AND deleted_at IS NULL
       ${search ? 'AND (name LIKE ? OR sku LIKE ?)' : ''}`,
      search ? [business_id, `%${search}%`, `%${search}%`] : [business_id]
    );

    return ok(res, rows, 'Productos', { total: Number(total[0].total) });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Obtener uno
// ─────────────────────────────────────────────
router.get('/:id', requirePermission('products.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT * FROM products WHERE id = ? AND business_id = ? AND deleted_at IS NULL`,
      [req.params.id, business_id]
    );
    if (!rows[0]) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado.' });
    }
    return ok(res, rows[0], 'Producto');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Crear (con límite de plan)
// ─────────────────────────────────────────────
router.post(
  '/',
  requirePermission('products.create'),
  checkPlanLimit('products'),
  async (req, res, next) => {
    try {
      const { business_id, id: userId } = req.user;
      const {
        sku, name, description, unit = 'pza',
        cost = 0, price = 0, tax_rate = 16,
        min_stock = 0, category_id = null,
      } = req.body;

      if (!name) {
        return res.status(400).json({ ok: false, message: 'El nombre es requerido.' });
      }

      const result = await query(
        `INSERT INTO products 
          (business_id, category_id, sku, name, description, unit, cost, price, tax_rate, min_stock, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [business_id, category_id, sku || null, name, description || null, unit, cost, price, tax_rate, min_stock, userId]
      );

      const product = await query(`SELECT * FROM products WHERE id = ?`, [result.insertId]);
      return created(res, product[0], 'Producto creado.');
    } catch (err) { next(err); }
  }
);

// ─────────────────────────────────────────────
// Actualizar
// ─────────────────────────────────────────────
router.put('/:id', requirePermission('products.edit'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const {
      sku, name, description, unit, cost, price, tax_rate, min_stock, category_id, status,
    } = req.body;

    await query(
      `UPDATE products SET
        sku = COALESCE(?, sku),
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        unit = COALESCE(?, unit),
        cost = COALESCE(?, cost),
        price = COALESCE(?, price),
        tax_rate = COALESCE(?, tax_rate),
        min_stock = COALESCE(?, min_stock),
        category_id = COALESCE(?, category_id),
        status = COALESCE(?, status),
        updated_at = NOW()
       WHERE id = ? AND business_id = ?`,
      [sku, name, description, unit, cost, price, tax_rate, min_stock, category_id, status, req.params.id, business_id]
    );

    const updated = await query(`SELECT * FROM products WHERE id = ?`, [req.params.id]);
    return ok(res, updated[0], 'Producto actualizado.');
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────
// Eliminar (soft delete)
// ─────────────────────────────────────────────
router.delete('/:id', requirePermission('products.delete'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    await query(
      `UPDATE products SET deleted_at = NOW() WHERE id = ? AND business_id = ?`,
      [req.params.id, business_id]
    );
    return ok(res, null, 'Producto eliminado.');
  } catch (err) { next(err); }
});

module.exports = router;