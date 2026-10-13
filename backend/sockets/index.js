'use strict';

const logger = require('../utils/logger');
const { verifyAccessToken } = require('../security/jwt');

function init(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      // Permitimos conexión anónima; se une a nada
      return next();
    }
    try {
      const payload = verifyAccessToken(token);
      socket.user = {
        id: payload.sub,
        business_id: payload.business_id,
        branch_id: payload.branch_id,
        role_id: payload.role_id,
        role_code: payload.role_code,
      };
      next();
    } catch {
      next(new Error('Token inválido'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`business:${socket.user.business_id}`);
      socket.join(`user:${socket.user.id}`);
      if (socket.user.branch_id) socket.join(`branch:${socket.user.branch_id}`);
      logger.debug(`Socket ${socket.id} unido a business:${socket.user.business_id}`);
    }

    socket.on('disconnect', (reason) => {
      logger.debug(`Socket ${socket.id} desconectado (${reason})`);
    });
  });

  logger.success('Sockets conectados.');
}

module.exports = { init };