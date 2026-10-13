'use strict';

const { body, validationResult } = require('express-validator');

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

const createSaleRules = [
  body('branch_id').isInt({ min: 1 }).withMessage('Sucursal requerida.'),
  body('items').isArray({ min: 1 }).withMessage('Debe incluir al menos un producto.'),
  body('items.*.product_id').isInt({ min: 1 }).withMessage('product_id inválido.'),
  body('items.*.quantity').isFloat({ gt: 0 }).withMessage('quantity debe ser mayor a 0.'),
  body('items.*.unit_price').optional().isFloat({ min: 0 }),
  body('items.*.discount').optional().isFloat({ min: 0 }),
  body('payments').isArray({ min: 1 }).withMessage('Debe incluir al menos un pago.'),
  body('payments.*.method').isIn(['cash', 'card', 'transfer', 'other']).withMessage('Método inválido.'),
  body('payments.*.amount').isFloat({ gt: 0 }).withMessage('Monto de pago inválido.'),
  body('customer_id').optional({ nullable: true }).isInt({ min: 1 }),
  body('discount').optional().isFloat({ min: 0 }),
  body('notes').optional().isLength({ max: 1000 }),
  handleValidation,
];

const cancelSaleRules = [
  body('reason').trim().isLength({ min: 3, max: 255 }).withMessage('Motivo requerido.'),
  handleValidation,
];

module.exports = { createSaleRules, cancelSaleRules };