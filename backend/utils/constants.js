'use strict';

const ROLES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MANAGER: 'manager',
  EMPLOYEE: 'employee',
  VIEWER: 'viewer',
};

const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  PENDING: 'pending',
};

const AUDIT_ACTIONS = {
  // Auth
  LOGIN_SUCCESS: 'auth.login.success',
  LOGIN_FAILED: 'auth.login.failed',
  LOGOUT: 'auth.logout',
  REGISTER: 'auth.register',
  REFRESH: 'auth.refresh',
  PASSWORD_RESET_REQUEST: 'auth.password.reset.request',
  PASSWORD_RESET_CONFIRM: 'auth.password.reset.confirm',

  // Ventas
  SALE_CREATE: 'sale.create',
  SALE_CANCEL: 'sale.cancel',

  // Inventario
  INVENTORY_ADJUST: 'inventory.adjust',

  // Suscripciones
  SUBSCRIPTION_UPDATE: 'subscription.update',
  SUBSCRIPTION_CANCEL: 'subscription.cancel',
  PAYMENT_RECEIVED: 'payment.received',
  PAYMENT_FAILED: 'payment.failed',
};

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

module.exports = {
  ROLES,
  USER_STATUS,
  AUDIT_ACTIONS,
  MAX_FAILED_ATTEMPTS,
  LOCK_MINUTES,
};