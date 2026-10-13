'use strict';

const bcrypt = require('bcrypt');
const env = require('../config/env');

/**
 * Genera hash de contraseña con bcrypt.
 */
async function hashPassword(plain) {
  const rounds = env.security.bcryptRounds;
  return bcrypt.hash(plain, rounds);
}

/**
 * Compara contraseña contra un hash.
 */
async function verifyPassword(plain, hash) {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}

/**
 * Valida fortaleza de contraseña.
 * Reglas: 8+ chars, al menos una mayúscula, una minúscula y un número.
 */
function isStrongPassword(plain) {
  if (typeof plain !== 'string') return false;
  if (plain.length < 8) return false;
  if (!/[A-Z]/.test(plain)) return false;
  if (!/[a-z]/.test(plain)) return false;
  if (!/[0-9]/.test(plain)) return false;
  return true;
}

module.exports = {
  hashPassword,
  verifyPassword,
  isStrongPassword,
};