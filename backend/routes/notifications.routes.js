'use strict';

const { Router } = require('express');
const { query } = require('../config/database');
const { ok } = require('../utils/response');
const { requireAuth } = require('../middleware/auth.middleware');

const router = Router();
router.use(requireAuth);

// Listar notificaciones del usuario (o broadcast del negocio)
router.get('/', async (req, res, next) => {
  try {
    const { business_id, id: userId } = req.user;
    const limit = Number(req.query.limit) || 50;
    const onlyUnread = req.query.unread === 'true';

    const rows = await query(
      `SELECT n.*, b.name AS branch_name
       FROM notifications n
       LEFT JOIN branches b ON b.id = n.branch_id
       WHERE n.business_id = ?
         AND (n.user_id = ? OR n.user_id IS NULL)
         ${onlyUnread ? 'AND n.read_at IS NULL' : ''}
       ORDER BY n.created_at DESC
       LIMIT ?`,
      [business_id, userId, limit]
    );

    const unread = await query(
      `SELECT COUNT(*) AS count FROM notifications
       WHERE business_id = ? AND (user_id = ? OR user_id IS NULL) AND read_at IS NULL`,
      [business_id, userId]
    );

    return ok(res, rows, 'Notificaciones', { unread: Number(unread[0].count) });
  } catch (err) { next(err); }
});

// Marcar como leída
router.patch('/:id/read', async (req, res, next) => {
  try {
    const { business_id, id: userId } = req.user;
    await query(
      `UPDATE notifications SET read_at = NOW()
       WHERE id = ? AND business_id = ? AND (user_id = ? OR user_id IS NULL)`,
      [req.params.id, business_id, userId]
    );
    return ok(res, null, 'Notificación marcada como leída.');
  } catch (err) { next(err); }
});

// Marcar todas como leídas
router.patch('/read-all', async (req, res, next) => {
  try {
    const { business_id, id: userId } = req.user;
    await query(
      `UPDATE notifications SET read_at = NOW()
       WHERE business_id = ? AND (user_id = ? OR user_id IS NULL) AND read_at IS NULL`,
      [business_id, userId]
    );
    return ok(res, null, 'Todas marcadas como leídas.');
  } catch (err) { next(err); }
});

module.exports = router;