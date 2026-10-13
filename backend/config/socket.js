'use strict';

const { Server } = require('socket.io');
const env = require('./env');
const logger = require('../utils/logger');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.security.corsOrigin,
      credentials: true,
    },
    path: '/socket.io',
    pingTimeout: 20000,
    pingInterval: 25000,
    maxHttpBufferSize: 1e6,
  });

  // Conectar handlers (auth, rooms, etc.)
  require('../sockets').init(io);

  logger.success('Socket.IO inicializado.');
  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.IO no ha sido inicializado.');
  return io;
}

module.exports = { initSocket, getIO };