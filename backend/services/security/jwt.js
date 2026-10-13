'use strict';

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');

/**
 * Access token (corto): se envía en cada request.
 * Payload mínimo: id, business_id, role_id, branch_id
 */
function signAccessToken(payload) {
  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
  });
}

/**
 * Refresh token (largo): solo para renovar el access.
 * Se firma con un secreto distinto.
 */
function signRefreshToken(payload) {
  return jwt.sign(payload, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn,
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.secret, {
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
  });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret, {
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
  });
}

/**
 * Hash SHA-256 del refresh token para guardarlo en BD.
 * Nunca guardamos el token en claro.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
};