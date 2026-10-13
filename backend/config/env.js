// backend/config/env.js
'use strict';

require('dotenv').config();

/**
 * Variables obligatorias para que el backend arranque.
 * Si falta alguna, el proceso se detiene con un mensaje claro.
 */
const REQUIRED = [
  'NODE_ENV',
  'PORT',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'ENCRYPTION_KEY',
];

const missing = REQUIRED.filter((key) => !process.env[key] || process.env[key].trim() === '');

if (missing.length > 0) {
  console.error('\n❌ Variables de entorno faltantes en .env:');
  missing.forEach((k) => console.error(`   - ${k}`));
  console.error('\nRevisa tu archivo .env antes de continuar.\n');
  process.exit(1);
}

// Validación de formato de ENCRYPTION_KEY (AES-256 → 32 bytes hex = 64 chars)
if (!/^[0-9a-fA-F]{64}$/.test(process.env.ENCRYPTION_KEY)) {
  console.error('\n❌ ENCRYPTION_KEY debe ser 64 caracteres hexadecimales (32 bytes).');
  console.error('   Genera una con: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"\n');
  process.exit(1);
}

const env = {
  nodeEnv: process.env.NODE_ENV,
  isProd: process.env.NODE_ENV === 'production',
  isDev: process.env.NODE_ENV !== 'production',

  port: Number(process.env.PORT) || 3000,
  appName: process.env.APP_NAME || 'Gestiona Business',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  encryptionKey: process.env.ENCRYPTION_KEY,

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET,
    folder: process.env.CLOUDINARY_FOLDER || 'gestiona-business',
  },

  resend: {
    apiKey: process.env.RESEND_API_KEY,
    fromEmail: process.env.RESEND_FROM_EMAIL,
    fromName: process.env.RESEND_FROM_NAME || 'Gestiona Business',
  },

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      : undefined,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  },

  google: {
    apiKey: process.env.GOOGLE_API_KEY,
  },

  mercadopago: {
    accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || '',
    publicKey: process.env.MERCADOPAGO_PUBLIC_KEY || '',
    webhookSecret: process.env.MERCADOPAGO_WEBHOOK_SECRET || '',
    webhookUrl: process.env.MERCADOPAGO_WEBHOOK_URL || '',
    planBusinessId: process.env.MERCADOPAGO_PLAN_BUSINESS_ID || '',
    planEnterpriseId: process.env.MERCADOPAGO_PLAN_ENTERPRISE_ID || '',
  },

  security: {
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 100,
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  },

  files: {
    maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 10,
    allowedTypes: (process.env.ALLOWED_FILE_TYPES || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  },
};

module.exports = env;