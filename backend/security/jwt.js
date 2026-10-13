'use strict';

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');

function signAccessToken(payload) {
  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
    algorithm: 'HS256',
  });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn,
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
    algorithm: 'HS256',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.secret, {
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
    algorithms: ['HS256'],
  });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret, {
    issuer: 'gestiona-business',
    audience: 'gestiona-app',
    algorithms: ['HS256'],
  });
}

/**
 * Hash SHA-256 para almacenar refresh tokens en BD.
 * Nunca guardamos el token original.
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