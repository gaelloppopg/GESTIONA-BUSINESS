// backend/app.js
'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const logger = require('./utils/logger');
const { ok } = require('./utils/response');

const indexRoutes = require('./routes/index.routes');
const notFound = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');

const app = express();

// ─────────────────────────────────────────────
// Seguridad base
// ─────────────────────────────────────────────
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: env.isProd ? undefined : false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: env.security.corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Rate limit global
app.use(
  rateLimit({
    windowMs: env.security.rateLimitWindowMs,
    max: env.security.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, message: 'Demasiadas solicitudes. Intenta más tarde.' },
  })
);

// ─────────────────────────────────────────────
// Parsers y compresión
// ─────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(compression());

// ─────────────────────────────────────────────
// Logs HTTP
// ─────────────────────────────────────────────
if (env.isDev) {
  app.use(morgan('dev'));
} else {
  app.use(
    morgan('combined', {
      stream: { write: (msg) => logger.http(msg.trim()) },
    })
  );
}

// ─────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  return ok(res, {
    uptime: process.uptime(),
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
  }, 'Servicio activo');
});

// ─────────────────────────────────────────────
// Archivos estáticos (solo dev; en prod → Cloudinary)
// ─────────────────────────────────────────────
if (env.isDev) {
  app.use('/uploads', express.static('uploads'));
}

// ─────────────────────────────────────────────
// API v1
// ─────────────────────────────────────────────
app.use('/api/v1', indexRoutes);

// ─────────────────────────────────────────────
// 404 y errores
// ─────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;