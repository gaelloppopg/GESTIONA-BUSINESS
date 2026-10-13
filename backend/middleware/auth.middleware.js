'use strict';

const { verifyAccessToken } = require('../security/jwt');
const { unauthorized } = require('../utils/response');

/**
 * Verifica el JWT en la cabecera Authorization: Bearer <token>.
 * Si es válido, deja el usuario en req.user.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return unauthorized(res, 'Token no proporcionado.');
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      business_id: payload.business_id,
      branch_id: payload.branch_id,
      role_id: payload.role_id,
      role_code: payload.role_code,
    };
    next();
  } catch (err) {
    return unauthorized(res, 'Token inválido o expirado.');
  }
}

/**
 * requireAuth opcional. No bloquea si no hay token,
 * pero si lo hay y es válido, carga req.user.
 */
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const payload = verifyAccessToken(token);
      req.user = {
        id: payload.sub,
        business_id: payload.business_id,
        branch_id: payload.branch_id,
        role_id: payload.role_id,
        role_code: payload.role_code,
      };
    } catch {
      // Ignoramos token inválido
    }
  }
  next();
}

module.exports = { requireAuth, optionalAuth };