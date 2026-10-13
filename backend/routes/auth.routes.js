'use strict';

const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const {
  registerRules,
  loginRules,
  refreshRules,
} = require('../validators/auth.validator');
const { requireAuth } = require('../middleware/auth.middleware');

const router = Router();

router.post('/register', registerRules, authController.register);
router.post('/login', loginRules, authController.login);
router.post('/refresh', refreshRules, authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);

module.exports = router;