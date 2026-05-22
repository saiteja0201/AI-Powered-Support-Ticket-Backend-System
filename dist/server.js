"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const constants_1 = require("./config/constants");
const database_1 = require("./config/database");
const redis_1 = require("./config/redis");
const socket_service_1 = require("./services/socket.service");
const notification_queue_1 = require("./queues/notification.queue");
const logger_1 = require("./utils/logger");
const server = http_1.default.createServer(app_1.default);
// Initialize Socket.io (functional)
(0, socket_service_1.initializeSocket)(server);
const bootServer = async () => {
    try {
        logger_1.logger.info('Initializing application bootstrap sequence...');
        // 1. Connect database
        await (0, database_1.connectDatabase)();
        // 2. Start background worker queue
        (0, notification_queue_1.startNotificationWorker)();
        // 3. Start server
        server.listen(constants_1.CONFIG.PORT, () => {
            logger_1.logger.info(`=========================================`);
            logger_1.logger.info(`  Server running in [${constants_1.CONFIG.NODE_ENV}] mode`);
            logger_1.logger.info(`  Listening on port: http://localhost:${constants_1.CONFIG.PORT}`);
            logger_1.logger.info(`=========================================`);
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to bootstrap application server:', error);
        process.exit(1);
    }
};
// Handle graceful shutdown
const gracefulShutdown = async (signal) => {
    logger_1.logger.info(`Received ${signal}. Starting graceful shutdown sequence...`);
    // Close server first to stop accepting new requests
    server.close(() => {
        logger_1.logger.info('HTTP server closed.');
    });
    try {
        // Disconnect Prisma
        await database_1.prisma.$disconnect();
        logger_1.logger.info('PostgreSQL database connection disconnected.');
        // Disconnect Redis connection
        await redis_1.redisConnection.quit();
        logger_1.logger.info('Redis connection disconnected.');
        logger_1.logger.info('Graceful shutdown completed successfully. Exiting process.');
        process.exit(0);
    }
    catch (error) {
        logger_1.logger.error('Error occurred during graceful shutdown:', error);
        process.exit(1);
    }
};
// Capture signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
    logger_1.logger.error('Unhandled Promise Rejection detected:', reason);
});
process.on('uncaughtException', (error) => {
    logger_1.logger.error('Uncaught Exception detected:', error);
    process.exit(1);
});
// Run boot process
bootServer();
//# sourceMappingURL=server.js.map