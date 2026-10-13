// backend/utils/logger.js
'use strict';

const env = require('../config/env');

const COLORS = {
  reset: '\x1b[0m',
  gray: '\x1b[90m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

const useColor = !env.isProd;

function paint(color, text) {
  return useColor ? `${COLORS[color]}${text}${COLORS.reset}` : text;
}

function stamp() {
  return new Date().toISOString();
}

function fmt(level, color, args) {
  const prefix = `${paint('gray', `[${stamp()}]`)} ${paint(color, level.padEnd(5))}`;
  return [prefix, ...args];
}

const logger = {
  info: (...args) => console.log(...fmt('INFO', 'cyan', args)),
  warn: (...args) => console.warn(...fmt('WARN', 'yellow', args)),
  error: (...args) => console.error(...fmt('ERROR', 'red', args)),
  success: (...args) => console.log(...fmt('OK', 'green', args)),
  debug: (...args) => {
    if (env.isDev) console.log(...fmt('DEBUG', 'magenta', args));
  },
  http: (...args) => console.log(...fmt('HTTP', 'blue', args)),
};

module.exports = logger;