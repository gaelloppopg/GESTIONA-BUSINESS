'use strict';

/**
 * Limpia un string eliminando etiquetas HTML y caracteres peligrosos.
 * Previene XSS.
 */
function cleanString(input) {
  if (typeof input !== 'string') return input;
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
}

/**
 * Limpia recursivamente un objeto.
 */
function cleanObject(obj) {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return cleanString(obj);
  if (Array.isArray(obj)) return obj.map(cleanObject);
  if (typeof obj === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(obj)) {
      cleaned[k] = cleanObject(v);
    }
    return cleaned;
  }
  return obj;
}

/**
 * Escapa caracteres especiales de SQL (defensa adicional,
 * aunque siempre usamos prepared statements).
 */
function escapeLike(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[%_\\]/g, (m) => '\\' + m);
}

/**
 * Valida email simple.
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email));
}

/**
 * Valida teléfono (formato flexible).
 */
function isValidPhone(phone) {
  return /^[+\d\s\-()]{7,30}$/.test(String(phone));
}

module.exports = {
  cleanString,
  cleanObject,
  escapeLike,
  isValidEmail,
  isValidPhone,
};