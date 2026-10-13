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
const { cleanObject } = require('./security/sanitize');
const { getCorsOptions } = require('./security/cors');

const indexRoutes = require('./routes/index.routes');
const notFound = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');

const app = express();

app.disable('x-powered-by');

// ─────────────────────────────────────────────
// Seguridad base
// ─────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: env.isProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
            connectSrc: ["'self'", 'https://api.mercadopago.com'],
            fontSrc: ["'self'", 'data:'],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
          },
        }
      : false,
    hsts: env.isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(cors(getCorsOptions()));

// ─────────────────────────────────────────────
// Rate limit GENERAL solo para la API
// ─────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: env.security.rateLimitWindowMs,
  max: env.security.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Demasiadas solicitudes. Intenta más tarde.' },
});
app.use('/api/', apiLimiter);

// ─────────────────────────────────────────────
// Rate limit ESTRICTO para auth
// ─────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Demasiados intentos de autenticación. Espera 15 minutos.' },
});
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);

// ─────────────────────────────────────────────
// Parsers y compresión
// ─────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(compression());

// ─────────────────────────────────────────────
// Sanitización global de inputs
// ─────────────────────────────────────────────
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = cleanObject(req.query);
  }
  next();
});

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
// Archivos estáticos en dev
// ─────────────────────────────────────────────
if (env.isDev) {
  app.use('/uploads', express.static('uploads'));
}

// ─────────────────────────────────────────────
// Frontend estático
// ─────────────────────────────────────────────
app.use(express.static('frontend'));

// ─────────────────────────────────────────────
// API v1
// ─────────────────────────────────────────────
app.use('/api/v1', indexRoutes);

// ─────────────────────────────────────────────
// Ruta raíz → index.html
// ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile('index.html', { root: 'frontend' });
});

// ─────────────────────────────────────────────
// 404 y errores
// ─────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;