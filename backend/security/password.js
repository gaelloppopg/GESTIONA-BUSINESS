'use strict';

const bcrypt = require('bcrypt');
const env = require('../config/env');

/**
 * Genera hash de contraseña con bcrypt.
 * Usa el número de rondas configurado en .env (por defecto 12).
 */
async function hashPassword(plain) {
  if (!plain || typeof plain !== 'string') {
    throw new Error('Contraseña inválida.');
  }
  return bcrypt.hash(plain, env.security.bcryptRounds);
}

/**
 * Compara contraseña contra un hash bcrypt.
 */
async function verifyPassword(plain, hash) {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}

/**
 * Valida fortaleza:
 * - Mínimo 8 caracteres
 * - Al menos 1 mayúscula
 * - Al menos 1 minúscula
 * - Al menos 1 número
 * - Rechaza las más comunes
 */
const BLACKLIST = [
  'password', '12345678', 'qwerty', 'admin', 'demo1234',
  'password1', 'abc12345', 'administrador', 'gestiona',
];

function isStrongPassword(plain) {
  if (typeof plain !== 'string') return false;
  if (plain.length < 8) return false;
  if (plain.length > 128) return false;
  if (!/[A-Z]/.test(plain)) return false;
  if (!/[a-z]/.test(plain)) return false;
  if (!/[0-9]/.test(plain)) return false;
  if (BLACKLIST.some((b) => plain.toLowerCase().includes(b))) return false;
  return true;
}

module.exports = {
  hashPassword,
  verifyPassword,
  isStrongPassword,
};