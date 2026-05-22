import http from 'http';
import app from './app';
import { CONFIG } from './config/constants';
import { connectDatabase, prisma } from './config/database';
import { redisConnection } from './config/redis';
import { initializeSocket } from './services/socket.service';
import { startNotificationWorker } from './queues/notification.queue';
import { logger } from './utils/logger';

const server = http.createServer(app);

// Initialize Socket.io (functional)
initializeSocket(server);

const bootServer = async (): Promise<void> => {
  try {
    logger.info('Initializing application bootstrap sequence...');

    // 1. Connect database
    await connectDatabase();

    // 2. Start background worker queue
    startNotificationWorker();

    // 3. Start server
    server.listen(CONFIG.PORT, () => {
      logger.info(`=========================================`);
      logger.info(`  Server running in [${CONFIG.NODE_ENV}] mode`);
      logger.info(`  Listening on port: http://localhost:${CONFIG.PORT}`);
      logger.info(`=========================================`);
    });
  } catch (error) {
    logger.error('Failed to bootstrap application server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
const gracefulShutdown = async (signal: string): Promise<void> => {
  logger.info(`Received ${signal}. Starting graceful shutdown sequence...`);

  // Close server first to stop accepting new requests
  server.close(() => {
    logger.info('HTTP server closed.');
  });

  try {
    // Disconnect Prisma
    await prisma.$disconnect();
    logger.info('PostgreSQL database connection disconnected.');

    // Disconnect Redis connection
    await redisConnection.quit();
    logger.info('Redis connection disconnected.');

    logger.info('Graceful shutdown completed successfully. Exiting process.');
    process.exit(0);
  } catch (error) {
    logger.error('Error occurred during graceful shutdown:', error);
    process.exit(1);
  }
};

// Capture signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason: any) => {
  logger.error('Unhandled Promise Rejection detected:', reason);
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception detected:', error);
  process.exit(1);
});

// Run boot process
bootServer();
