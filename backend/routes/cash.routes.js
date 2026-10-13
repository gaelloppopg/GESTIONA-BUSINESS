'use strict';

const { Router } = require('express');
const { query, withTransaction } = require('../config/database');
const { ok, created } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');
const { requirePermission } = require('../middleware/permission.middleware');

const router = Router();
router.use(requireAuth);

// Sesión abierta actual (por sucursal)
router.get('/current', requirePermission('cash.view'), async (req, res, next) => {
  try {
    const { business_id, branch_id } = req.user;
    const bId = req.query.branch_id ? Number(req.query.branch_id) : branch_id;

    const rows = await query(
      `SELECT cs.*, 
              u.first_name AS opened_by_name,
              b.name AS branch_name
       FROM cash_sessions cs
       JOIN users u ON u.id = cs.opened_by
       JOIN branches b ON b.id = cs.branch_id
       WHERE cs.business_id = ? AND cs.branch_id = ? AND cs.status = 'open'
       ORDER BY cs.id DESC LIMIT 1`,
      [business_id, bId]
    );

    if (!rows[0]) return ok(res, null, 'No hay caja abierta.');

    // Traer los movimientos
    const movements = await query(
      `SELECT cm.*, u.first_name, u.last_name
       FROM cash_movements cm
       LEFT JOIN users u ON u.id = cm.user_id
       WHERE cm.session_id = ?
       ORDER BY cm.created_at DESC`,
      [rows[0].id]
    );

    return ok(res, { ...rows[0], movements }, 'Caja abierta.');
  } catch (err) { next(err); }
});

// Historial de sesiones
router.get('/sessions', requirePermission('cash.view'), async (req, res, next) => {
  try {
    const { business_id } = req.user;
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;
    const limit = Number(req.query.limit) || 50;

    const rows = await query(
      `SELECT cs.*, 
              u1.first_name AS opened_by_name,
              u2.first_name AS closed_by_name,
              b.name AS branch_name
       FROM cash_sessions cs
       JOIN users u1 ON u1.id = cs.opened_by
       LEFT JOIN users u2 ON u2.id = cs.closed_by
       JOIN branches b ON b.id = cs.branch_id
       WHERE cs.business_id = ?
       ${branchId ? 'AND cs.branch_id = ?' : ''}
       ORDER BY cs.opened_at DESC
       LIMIT ?`,
      branchId ? [business_id, branchId, limit] : [business_id, limit]
    );

    return ok(res, rows, 'Sesiones de caja');
  } catch (err) { next(err); }
});

// Abrir caja
router.post('/open', requirePermission('cash.open'), async (req, res, next) => {
  try {
    const { business_id, branch_id, id: userId } = req.user;
    const { opening_amount = 0, notes = null } = req.body;
    const bId = req.body.branch_id ? Number(req.body.branch_id) : branch_id;

    // Verifica si ya hay una abierta
    const existing = await query(
      `SELECT id FROM cash_sessions
       WHERE business_id = ? AND branch_id = ? AND status = 'open'`,
      [business_id, bId]
    );
    if (existing[0]) {
      return res.status(409).json({ ok: false, message: 'Ya hay una caja abierta en esta sucursal.' });
    }

    const result = await query(
      `INSERT INTO cash_sessions
        (business_id, branch_id, opened_by, opening_amount, status, opened_at, notes)
       VALUES (?, ?, ?, ?, 'open', NOW(), ?)`,
      [business_id, bId, userId, Number(opening_amount) || 0, notes]
    );

    const session = await query(`SELECT * FROM cash_sessions WHERE id = ?`, [result.insertId]);
    return created(res, session[0], 'Caja abierta.');
  } catch (err) { next(err); }
});

// Registrar movimiento manual (in / out / withdraw / deposit)
router.post('/movement', requirePermission('cash.movement'), async (req, res, next) => {
  try {
    const { business_id, branch_id, id: userId } = req.user;
    const { movement_type, amount, concept } = req.body;

    if (!['in', 'out', 'withdraw', 'deposit'].includes(movement_type)) {
      return res.status(400).json({ ok: false, message: 'Tipo de movimiento inválido.' });
    }
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ ok: false, message: 'Monto inválido.' });
    }

    const session = await query(
      `SELECT id FROM cash_sessions
       WHERE business_id = ? AND branch_id = ? AND status = 'open'
       ORDER BY id DESC LIMIT 1`,
      [business_id, branch_id]
    );
    if (!session[0]) {
      return res.status(400).json({ ok: false, message: 'No hay caja abierta.' });
    }

    await query(
      `INSERT INTO cash_movements
        (session_id, business_id, branch_id, user_id, movement_type, amount, concept)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [session[0].id, business_id, branch_id, userId, movement_type, Number(amount), concept || null]
    );

    return ok(res, null, 'Movimiento registrado.');
  } catch (err) { next(err); }
});

// Cerrar caja
router.post('/close', requirePermission('cash.close'), async (req, res, next) => {
  try {
    const { business_id, branch_id, id: userId } = req.user;
    const { declared_amount } = req.body;

    return await withTransaction(async (conn) => {
      const [sessions] = await conn.execute(
        `SELECT * FROM cash_sessions
         WHERE business_id = ? AND branch_id = ? AND status = 'open'
         ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [business_id, branch_id]
      );
      const session = sessions[0];
      if (!session) {
        return res.status(400).json({ ok: false, message: 'No hay caja abierta.' });
      }

      // Calcular efectivo esperado
      const [cashRows] = await conn.execute(
        `SELECT 
          COALESCE(SUM(CASE WHEN movement_type = 'sale' THEN amount
                            WHEN movement_type IN ('in','deposit') THEN amount
                            ELSE 0 END), 0) AS inflows,
          COALESCE(SUM(CASE WHEN movement_type IN ('out','withdraw') THEN amount
                            ELSE 0 END), 0) AS outflows
         FROM cash_movements WHERE session_id = ?`,
        [session.id]
      );

      const inflows = Number(cashRows[0].inflows);
      const outflows = Number(cashRows[0].outflows);
      const expected = Number(session.opening_amount) + inflows - outflows;
      const declared = Number(declared_amount) || 0;
      const difference = declared - expected;

      await conn.execute(
        `UPDATE cash_sessions SET
          expected_amount = ?,
          declared_amount = ?,
          difference = ?,
          total_cash_in = ?,
          total_cash_out = ?,
          status = 'closed',
          closed_by = ?,
          closed_at = NOW()
         WHERE id = ?`,
        [expected, declared, difference, inflows, outflows, userId, session.id]
      );

      return ok(res, {
        session_id: session.id,
        opening_amount: Number(session.opening_amount),
        inflows,
        outflows,
        expected,
        declared,
        difference,
      }, 'Caja cerrada.');
    });
  } catch (err) { next(err); }
});

module.exports = router;