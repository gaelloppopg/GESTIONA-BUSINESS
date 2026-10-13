'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();
router.use(requireAuth);

// Inventario general (con filtros)
router.get('/', requirePermission('inventory.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;
    const onlyLowStock = req.query.low_stock === 'true';

    const conditions = ['i.business_id = ?', 'p.deleted_at IS NULL'];
    const params = [business_id];

    if (branchId) {
      conditions.push('i.branch_id = ?');
      params.push(branchId);
    }
    if (onlyLowStock) {
      conditions.push('i.quantity <= p.min_stock');
    }

    const rows = await query(
      `SELECT 
        i.id, i.branch_id, i.product_id, i.quantity, i.last_movement_at,
        p.sku, p.name AS product_name, p.unit, p.cost, p.price, p.min_stock, p.track_stock,
        b.name AS branch_name
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       JOIN branches b ON b.id = i.branch_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.name ASC`,
      params
    );

    return ok(res, rows, 'Inventario');
  } catch (err) { next(err); }
});

// Movimientos de un producto (kardex)
router.get('/movements/:productId', requirePermission('inventory.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const limit = Number(req.query.limit) || 50;
    const rows = await query(
      `SELECT m.*, u.first_name, u.last_name, b.name AS branch_name
       FROM inventory_movements m
       LEFT JOIN users u ON u.id = m.user_id
       LEFT JOIN branches b ON b.id = m.branch_id
       WHERE m.business_id = ? AND m.product_id = ?
       ORDER BY m.created_at DESC
       LIMIT ?`,
      [business_id, req.params.productId, limit]
    );
    return ok(res, rows, 'Movimientos');
  } catch (err) { next(err); }
});

// Ajuste manual de inventario
router.post('/adjust', requirePermission('inventory.adjust'), async (req, res, next) => {
  try {
    const { business_id, id: userId } = req.user;
    const { branch_id, product_id, new_quantity, reason } = req.body;

    if (!branch_id || !product_id || new_quantity == null) {
      return res.status(400).json({ ok: false, message: 'branch_id, product_id y new_quantity son requeridos.' });
    }
    if (!reason || reason.length < 3) {
      return res.status(400).json({ ok: false, message: 'El motivo es requerido.' });
    }

    const { withTransaction } = require('../config/database');

    const result = await withTransaction(async (conn) => {
      const [current] = await conn.execute(
        `SELECT id, quantity FROM inventory 
         WHERE business_id = ? AND branch_id = ? AND product_id = ? FOR UPDATE`,
        [business_id, branch_id, product_id]
      );

      const before = current[0] ? Number(current[0].quantity) : 0;
      const after = Number(new_quantity);
      const delta = after - before;

      if (current[0]) {
        await conn.execute(
          `UPDATE inventory SET quantity = ?, last_movement_at = NOW() WHERE id = ?`,
          [after, current[0].id]
        );
      } else {
        await conn.execute(
          `INSERT INTO inventory (business_id, branch_id, product_id, quantity, last_movement_at)
           VALUES (?, ?, ?, ?, NOW())`,
          [business_id, branch_id, product_id, after]
        );
      }

      await conn.execute(
        `INSERT INTO inventory_movements 
          (business_id, branch_id, product_id, movement_type, quantity, quantity_before, quantity_after, reference_type, reason, user_id)
         VALUES (?, ?, ?, 'adjustment', ?, ?, ?, 'manual', ?, ?)`,
        [business_id, branch_id, product_id, delta, before, after, reason, userId]
      );

      return { before, after, delta };
    });

    return ok(res, result, 'Inventario ajustado.');
  } catch (err) { next(err); }
});

// Alertas de stock bajo
router.get('/alerts', requirePermission('inventory.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const rows = await query(
      `SELECT 
        i.branch_id, b.name AS branch_name,
        i.product_id, p.sku, p.name AS product_name,
        i.quantity, p.min_stock, p.unit
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       JOIN branches b ON b.id = i.branch_id
       WHERE i.business_id = ?
         AND p.status = 'active'
         AND p.track_stock = 1
         AND i.quantity <= p.min_stock
       ORDER BY (i.quantity / NULLIF(p.min_stock, 0)) ASC`,
      [business_id]
    );
    return ok(res, rows, 'Alertas de stock');
  } catch (err) { next(err); }
});

module.exports = router;