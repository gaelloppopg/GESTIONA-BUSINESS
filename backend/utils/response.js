// backend/utils/response.js
'use strict';

/**
 * Formato uniforme de respuesta:
 * {
 *   ok: true|false,
 *   message: string,
 *   data: any,
 *   meta: { ... }   // paginación, etc.
 * }
 */

function ok(res, data = null, message = 'OK', meta = undefined, status = 200) {
  const body = { ok: true, message, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

function created(res, data = null, message = 'Recurso creado') {
  return ok(res, data, message, undefined, 201);
}

function badRequest(res, message = 'Solicitud inválida', errors = undefined) {
  const body = { ok: false, message };
  if (errors) body.errors = errors;
  return res.status(400).json(body);
}

function unauthorized(res, message = 'No autenticado') {
  return res.status(401).json({ ok: false, message });
}

function forbidden(res, message = 'No autorizado') {
  return res.status(403).json({ ok: false, message });
}

function notFound(res, message = 'Recurso no encontrado') {
  return res.status(404).json({ ok: false, message });
}

function conflict(res, message = 'Conflicto con el estado actual') {
  return res.status(409).json({ ok: false, message });
}

function tooMany(res, message = 'Demasiadas solicitudes') {
  return res.status(429).json({ ok: false, message });
}

function serverError(res, message = 'Error interno del servidor', details = undefined) {
  const body = { ok: false, message };
  if (details) body.details = details;
  return res.status(500).json(body);
}

module.exports = {
  ok,
  created,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  tooMany,
  serverError,
};