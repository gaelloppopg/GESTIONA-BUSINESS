'use strict';

const { query } = require('../config/database');

async function findByEmail(email) {
  const rows = await query(
    `SELECT u.*, r.code AS role_code
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = ? AND u.deleted_at IS NULL
     LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const rows = await query(
    `SELECT u.*, r.code AS role_code
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = ? AND u.deleted_at IS NULL
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function create(data) {
  const rows = await query(
    `INSERT INTO users
      (business_id, branch_id, role_id, first_name, last_name, email, phone,
       password_hash, status, email_verified_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.business_id,
      data.branch_id || null,
      data.role_id,
      data.first_name,
      data.last_name || null,
      data.email,
      data.phone || null,
      data.password_hash,
      data.status || 'pending',
      data.email_verified_at || null,
    ]
  );
  return rows.insertId;
}

async function updateLastLogin(id) {
  await query(
    `UPDATE users
     SET last_login_at = NOW(), last_activity_at = NOW(), failed_attempts = 0, locked_until = NULL
     WHERE id = ?`,
    [id]
  );
}

async function incrementFailedAttempts(id) {
  await query(
    `UPDATE users
     SET failed_attempts = failed_attempts + 1
     WHERE id = ?`,
    [id]
  );
}

async function lockUntil(id, until) {
  await query(
    `UPDATE users SET locked_until = ? WHERE id = ?`,
    [until, id]
  );
}

async function resetFailedAttempts(id) {
  await query(
    `UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?`,
    [id]
  );
}

async function updatePassword(id, passwordHash) {
  await query(
    `UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?`,
    [passwordHash, id]
  );
}

module.exports = {
  findByEmail,
  findById,
  create,
  updateLastLogin,
  incrementFailedAttempts,
  lockUntil,
  resetFailedAttempts,
  updatePassword,
};