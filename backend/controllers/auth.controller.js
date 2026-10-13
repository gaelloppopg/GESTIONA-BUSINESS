'use strict';

const authService = require('../services/auth.service');
const { ok, created } = require('../utils/response');

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body, req);
    return created(res, result, 'Cuenta creada. ¡Bienvenido!');
  } catch (err) { next(err); }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body, req);
    return ok(res, result, 'Login exitoso.');
  } catch (err) { next(err); }
}

async function refresh(req, res, next) {
  try {
    const result = await authService.refresh(req.body, req);
    return ok(res, result, 'Token renovado.');
  } catch (err) { next(err); }
}

async function logout(req, res, next) {
  try {
    const result = await authService.logout(req.body, req);
    return ok(res, result, 'Sesión cerrada.');
  } catch (err) { next(err); }
}

async function me(req, res, next) {
  try {
    const user = await authService.me(req.user.id);
    return ok(res, user, 'Usuario actual.');
  } catch (err) { next(err); }
}

module.exports = { register, login, refresh, logout, me };