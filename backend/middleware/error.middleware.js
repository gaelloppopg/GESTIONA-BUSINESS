'use strict';

const env = require('../config/env');
const logger = require('../utils/logger');
const { serverError, badRequest } = require('../utils/response');

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  logger.error(`${req.method} ${req.originalUrl} →`, err.message);

  // MySQL: duplicate entry
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      ok: false,
      message: 'Registro duplicado.',
      detail: env.isDev ? err.sqlMessage : undefined,
    });
  }

  // MySQL: FK inválida
  if (err && err.code === 'ER_NO_REFERENCED_ROW_2') {
    return badRequest(res, 'Referencia inválida: el registro relacionado no existe.');
  }

  // JSON malformado
  if (err && err.type === 'entity.parse.failed') {
    return badRequest(res, 'JSON malformado en el cuerpo de la solicitud.');
  }

  // JWT expirado
  if (err && err.name === 'TokenExpiredError') {
    return res.status(401).json({ ok: false, message: 'Token expirado.' });
  }

  // JWT inválido
  if (err && err.name === 'JsonWebTokenError') {
    return res.status(401).json({ ok: false, message: 'Token inválido.' });
  }

  // CORS bloqueado
  if (err && err.message && err.message.includes('CORS')) {
    return res.status(403).json({ ok: false, message: 'Origen no permitido.' });
  }

  // Errores propios con status
  if (err && err.status && err.status >= 400 && err.status < 600) {
    const body = { ok: false, message: err.message || 'Error' };
    if (err.code) body.code = err.code;
    if (err.details) body.details = err.details;
    return res.status(err.status).json(body);
  }

  // Genérico → 500
  return serverError(
    res,
    env.isProd ? 'Error interno del servidor.' : err.message,
    env.isDev ? { stack: err.stack } : undefined
  );
};