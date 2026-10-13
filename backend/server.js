'use strict';

const http = require('http');
const env = require('./config/env');
const logger = require('./utils/logger');
const app = require('./app');
const { testConnection, closePool } = require('./config/database');
const { initSocket } = require('./config/socket');

async function bootstrap() {
  try {
    logger.info(`Entorno: ${env.nodeEnv}`);
    logger.info('Verificando conexión a MySQL...');
    await testConnection();

    const server = http.createServer(app);

    initSocket(server);

    server.listen(env.port, () => {
      logger.success(`🚀 Gestiona Business API escuchando en ${env.appUrl}`);
      logger.info(`   Health:  ${env.appUrl}/health`);
      logger.info(`   API v1:  ${env.appUrl}/api/v1`);
    });

    const shutdown = async (signal) => {
      logger.warn(`Señal recibida: ${signal}. Cerrando servidor...`);
      server.close(async () => {
        try {
          await closePool();
        } catch (err) {
          logger.error('Error cerrando pool MySQL:', err.message);
        }
        logger.info('Servidor cerrado correctamente.');
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forzando salida después de 10s.');
        process.exit(1);
      }, 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled Rejection:', reason);
    });

    process.on('uncaughtException', (err) => {
      logger.error('Uncaught Exception:', err);
      shutdown('uncaughtException');
    });
  } catch (err) {
    logger.error('❌ No se pudo arrancar el servidor:');
    logger.error(err.message);
    process.exit(1);
  }
}

bootstrap();