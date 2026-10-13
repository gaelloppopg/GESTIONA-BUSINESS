'use strict';

const { body, validationResult } = require('express-validator');
const { isStrongPassword } = require('../security/password');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      ok: false,
      message: 'Datos inválidos.',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

const registerRules = [
  body('first_name').trim().isLength({ min: 2, max: 100 }).withMessage('Nombre inválido.'),
  body('last_name').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('Email inválido.').normalizeEmail(),
  body('phone').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('password').isString().custom((value) => {
    if (!isStrongPassword(value)) {
      throw new Error('La contraseña debe tener 8+ caracteres, mayúscula, minúscula y número.');
    }
    return true;
  }),
  body('business_name').optional({ nullable: true }).trim().isLength({ max: 150 }),
  handleValidation,
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Email inválido.').normalizeEmail(),
  body('password').isString().isLength({ min: 1 }).withMessage('Contraseña requerida.'),
  handleValidation,
];

const refreshRules = [
  body('refresh_token').isString().isLength({ min: 20 }).withMessage('Refresh token requerido.'),
  handleValidation,
];

module.exports = { registerRules, loginRules, refreshRules };