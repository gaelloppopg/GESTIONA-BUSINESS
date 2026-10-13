// backend/config/database.js
'use strict';

const mysql = require('mysql2/promise');
const env = require('./env');
const logger = require('../utils/logger');

/**
 * Pool global reutilizable.
 * mysql2 se encarga de mantener conexiones vivas y de reconectar.
 */
const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
  timezone: 'Z',
  dateStrings: false,
  multipleStatements: false, // evita un vector de SQL Injection
  decimalNumbers: true,
});

/**
 * Verifica que la base de datos responde.
 * Se ejecuta al arrancar el servidor.
 */
async function testConnection() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query('SELECT DATABASE() AS db, VERSION() AS version, NOW() AS now');
    logger.success(
      `MySQL conectado → db="${rows[0].db}" | versión=${rows[0].version} | hora=${rows[0].now}`
    );
    return rows[0];
  } finally {
    conn.release();
  }
}

/**
 * Ejecuta una query simple.
 */
async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/**
 * Ejecuta una función dentro de una transacción.
 * Si la función lanza, se hace ROLLBACK automático.
 *
 * Uso:
 *   await withTransaction(async (conn) => {
 *     await conn.execute('INSERT ...', [...]);
 *     await conn.execute('UPDATE ...', [...]);
 *   });
 */
async function withTransaction(handler) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await handler(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch (rollbackErr) {
      logger.error('Error al hacer ROLLBACK:', rollbackErr);
    }
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Cierra el pool (para apagado limpio).
 */
async function closePool() {
  await pool.end();
  logger.info('Pool MySQL cerrado.');
}

module.exports = {
  pool,
  query,
  withTransaction,
  testConnection,
  closePool,
};