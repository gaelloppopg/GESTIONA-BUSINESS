'use strict';

const { query } = require('../config/database');
const { forbidden } = require('../utils/response');

/**
 * Cache en memoria de permisos por rol (se recarga al vuelo si no existe).
 */
const rolePermissionCache = new Map();

async function loadPermissions(roleId) {
  if (rolePermissionCache.has(roleId)) return rolePermissionCache.get(roleId);
  const rows = await query(
    `SELECT p.code
     FROM role_permissions rp
     JOIN permissions p ON p.id = rp.permission_id
     WHERE rp.role_id = ?`,
    [roleId]
  );
  const set = new Set(rows.map((r) => r.code));
  rolePermissionCache.set(roleId, set);
  return set;
}

function clearPermissionCache(roleId) {
  if (roleId === undefined) rolePermissionCache.clear();
  else rolePermissionCache.delete(roleId);
}

/**
 * Middleware factory: requirePermission('sales.create')
 */
function requirePermission(...codes) {
  return async (req, res, next) => {
    try {
      if (!req.user) return forbidden(res, 'No autenticado.');

      const perms = await loadPermissions(req.user.role_id);
      const hasAll = codes.every((c) => perms.has(c));
      if (!hasAll) {
        return forbidden(res, `Falta permiso: ${codes.join(', ')}`);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Igual pero pasa si tiene AL MENOS uno.
 */
function requireAnyPermission(...codes) {
  return async (req, res, next) => {
    try {
      if (!req.user) return forbidden(res, 'No autenticado.');
      const perms = await loadPermissions(req.user.role_id);
      const hasAny = codes.some((c) => perms.has(c));
      if (!hasAny) {
        return forbidden(res, `Falta permiso: alguno de [${codes.join(', ')}]`);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  requirePermission,
  requireAnyPermission,
  clearPermissionCache,
};