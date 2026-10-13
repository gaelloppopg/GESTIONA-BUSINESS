// backend/middleware/notFound.middleware.js
'use strict';

const { notFound } = require('../utils/response');

module.exports = function notFoundHandler(req, res) {
  return notFound(res, `Ruta no encontrada: ${req.method} ${req.originalUrl}`);
};