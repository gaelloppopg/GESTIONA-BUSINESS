'use strict';

const userModel = require('../models/user.model');
const { hashPassword, verifyPassword } = require('../security/password');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../security/jwt');
const { query } = require('../config/database');
const env = require('../config/env');
const logger = require('../utils/logger');
const anomalyDetection = require('../security/anomalyDetection');
const {
  MAX_FAILED_ATTEMPTS,
  LOCK_MINUTES,
  USER_STATUS,
  AUDIT_ACTIONS,
} = require('../utils/constants');

// ══════════════════════════════════════════════════════════════
// Helpers
// ══════════════════════════════════════════════════════════════

function buildAccessPayload(user) {
  return {
    sub: user.id,
    business_id: user.business_id,
    branch_id: user.branch_id,
    role_id: user.role_id,
    role_code: user.role_code,
  };
}

async function registerSession(userId, refreshToken, req) {
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await query(
    `INSERT INTO user_sessions
      (user_id, refresh_token_hash, user_agent, ip_address, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      userId,
      tokenHash,
      (req.headers['user-agent'] || '').slice(0, 255),
      (req.ip || '').slice(0, 45),
      expiresAt,
    ]
  );
}

async function writeAudit({
  userId, action, status = 'success', message, req, businessId, branchId,
}) {
  try {
    await query(
      `INSERT INTO audit_logs
        (business_id, branch_id, user_id, action, status, message, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        businessId || null,
        branchId || null,
        userId || null,
        action,
        status,
        message || null,
        (req.ip || '').slice(0, 45),
        (req.headers['user-agent'] || '').slice(0, 255),
      ]
    );
  } catch (err) {
    logger.warn('No se pudo escribir auditoría:', err.message);
  }
}

async function recordLoginAttempt(email, ip, userAgent, success) {
  try {
    await query(
      `INSERT INTO login_attempts (email, ip_address, user_agent, success)
       VALUES (?, ?, ?, ?)`,
      [
        email,
        (ip || '').slice(0, 45),
        (userAgent || '').slice(0, 255),
        success ? 1 : 0,
      ]
    );
  } catch (err) {
    logger.warn('No se pudo registrar intento de login:', err.message);
  }
}

// ══════════════════════════════════════════════════════════════
// Registro
// ══════════════════════════════════════════════════════════════
async function register({ first_name, last_name, email, password, phone, business_name }, req) {
  const existing = await userModel.findByEmail(email);
  if (existing) {
    const err = new Error('El correo ya está registrado.');
    err.status = 409;
    throw err;
  }

  // Crear negocio
  const businessResult = await query(
    `INSERT INTO businesses (name, email, status)
     VALUES (?, ?, 'active')`,
    [business_name || `Negocio de ${first_name}`, email]
  );
  const businessId = businessResult.insertId;

  // Crear usuario owner
  const passwordHash = await hashPassword(password);
  const userId = await userModel.create({
    business_id: businessId,
    branch_id: null,
    role_id: 1,
    first_name,
    last_name,
    email,
    phone,
    password_hash: passwordHash,
    status: USER_STATUS.ACTIVE,
    email_verified_at: new Date(),
  });

  // Crear suscripción FREE
  const subService = require('./subscription.service');
  try {
    await subService.createFreeSubscription(businessId);
  } catch (err) {
    logger.warn('No se pudo crear la suscripción FREE:', err.message);
  }

  await writeAudit({
    userId,
    action: AUDIT_ACTIONS.REGISTER,
    req,
    businessId,
    message: `Usuario registrado: ${email}`,
  });

  const user = await userModel.findById(userId);
  return issueTokens(user, req);
}

// ══════════════════════════════════════════════════════════════
// Login
// ══════════════════════════════════════════════════════════════
async function login({ email, password }, req) {
  const user = await userModel.findByEmail(email);
  if (!user) {
    // Registra el intento con email inexistente
    await recordLoginAttempt(email, req.ip, req.headers['user-agent'], false);
    await anomalyDetection.detectBruteForce(email, req.ip).catch(() => {});

    await writeAudit({
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      status: 'failure',
      req,
      message: `Intento con email inexistente: ${email}`,
    });

    const err = new Error('Credenciales inválidas.');
    err.status = 401;
    throw err;
  }

  // Cuenta bloqueada por intentos fallidos
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    const err = new Error(`Cuenta bloqueada temporalmente hasta ${user.locked_until}`);
    err.status = 423;
    throw err;
  }

  // Cuenta no activa
  if (user.status !== USER_STATUS.ACTIVE) {
    const err = new Error('La cuenta no está activa.');
    err.status = 403;
    throw err;
  }

  const isValid = await verifyPassword(password, user.password_hash);

  // Registra el intento (exitoso o fallido)
  await recordLoginAttempt(email, req.ip, req.headers['user-agent'], isValid);

  if (!isValid) {
    await userModel.incrementFailedAttempts(user.id);

    if (user.failed_attempts + 1 >= MAX_FAILED_ATTEMPTS) {
      const until = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      await userModel.lockUntil(user.id, until);
    }

    // Detección de anomalías
    await anomalyDetection.detectBruteForce(email, req.ip).catch(() => {});

    await writeAudit({
      userId: user.id,
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      status: 'failure',
      req,
      businessId: user.business_id,
      branchId: user.branch_id,
      message: `Contraseña incorrecta para ${email}`,
    });

    const err = new Error('Credenciales inválidas.');
    err.status = 401;
    throw err;
  }

  await userModel.updateLastLogin(user.id);
  await writeAudit({
    userId: user.id,
    action: AUDIT_ACTIONS.LOGIN_SUCCESS,
    req,
    businessId: user.business_id,
    branchId: user.branch_id,
    message: `Login exitoso: ${email}`,
  });

  const fresh = await userModel.findById(user.id);
  return issueTokens(fresh, req);
}

// ══════════════════════════════════════════════════════════════
// Refresh / Logout
// ══════════════════════════════════════════════════════════════
async function refresh({ refresh_token }, req) {
  let payload;
  try {
    payload = verifyRefreshToken(refresh_token);
  } catch {
    const err = new Error('Refresh token inválido o expirado.');
    err.status = 401;
    throw err;
  }

  const tokenHash = hashToken(refresh_token);
  const sessions = await query(
    `SELECT id, revoked_at, expires_at FROM user_sessions
     WHERE user_id = ? AND refresh_token_hash = ?
     ORDER BY id DESC LIMIT 1`,
    [payload.sub, tokenHash]
  );
  const session = sessions[0];
  if (!session || session.revoked_at || new Date(session.expires_at) < new Date()) {
    const err = new Error('Sesión no válida.');
    err.status = 401;
    throw err;
  }

  const user = await userModel.findById(payload.sub);
  if (!user || user.status !== USER_STATUS.ACTIVE) {
    const err = new Error('Usuario no válido.');
    err.status = 401;
    throw err;
  }

  await query(`UPDATE user_sessions SET revoked_at = NOW() WHERE id = ?`, [session.id]);

  await writeAudit({
    userId: user.id,
    action: AUDIT_ACTIONS.REFRESH,
    req,
    businessId: user.business_id,
    branchId: user.branch_id,
  });

  return issueTokens(user, req);
}

async function logout({ refresh_token }, req) {
  if (!refresh_token) return { ok: true };
  try {
    const payload = verifyRefreshToken(refresh_token);
    const tokenHash = hashToken(refresh_token);
    await query(
      `UPDATE user_sessions SET revoked_at = NOW()
       WHERE user_id = ? AND refresh_token_hash = ? AND revoked_at IS NULL`,
      [payload.sub, tokenHash]
    );
    await writeAudit({
      userId: payload.sub,
      action: AUDIT_ACTIONS.LOGOUT,
      req,
      businessId: payload.business_id,
      branchId: payload.branch_id,
    });
  } catch {
    // Ignorar errores
  }
  return { ok: true };
}

// ══════════════════════════════════════════════════════════════
// Emisión de tokens
// ══════════════════════════════════════════════════════════════
async function issueTokens(user, req) {
  const accessToken = signAccessToken(buildAccessPayload(user));
  const refreshToken = signRefreshToken({ sub: user.id });
  await registerSession(user.id, refreshToken, req);

  const permRows = await query(
    `SELECT p.code
     FROM role_permissions rp
     JOIN permissions p ON p.id = rp.permission_id
     WHERE rp.role_id = ?`,
    [user.role_id]
  );
  const permissions = permRows.map((r) => r.code);

  return {
    user: {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      business_id: user.business_id,
      branch_id: user.branch_id,
      role_id: user.role_id,
      role_code: user.role_code,
      status: user.status,
    },
    permissions,
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: 'Bearer',
    expires_in: env.jwt.expiresIn,
  };
}

// ══════════════════════════════════════════════════════════════
// Me
// ══════════════════════════════════════════════════════════════
async function me(userId) {
  const user = await userModel.findById(userId);
  if (!user) {
    const err = new Error('Usuario no encontrado.');
    err.status = 404;
    throw err;
  }

  const permRows = await query(
    `SELECT p.code
     FROM role_permissions rp
     JOIN permissions p ON p.id = rp.permission_id
     WHERE rp.role_id = ?`,
    [user.role_id]
  );

  return {
    id: user.id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    business_id: user.business_id,
    branch_id: user.branch_id,
    role_id: user.role_id,
    role_code: user.role_code,
    status: user.status,
    last_login_at: user.last_login_at,
    last_activity_at: user.last_activity_at,
    permissions: permRows.map((r) => r.code),
  };
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
};