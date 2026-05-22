"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedisClient = exports.redisConnection = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const constants_1 = require("./constants");
const logger_1 = require("../utils/logger");
const redisConfig = {
    host: constants_1.CONFIG.REDIS.HOST,
    port: constants_1.CONFIG.REDIS.PORT,
    password: constants_1.CONFIG.REDIS.PASSWORD,
    maxRetriesPerRequest: null, // BullMQ requirement
};
exports.redisConnection = new ioredis_1.default(redisConfig);
exports.redisConnection.on('connect', () => {
    logger_1.logger.info(`Successfully connected to Redis at ${constants_1.CONFIG.REDIS.HOST}:${constants_1.CONFIG.REDIS.PORT}`);
});
exports.redisConnection.on('error', (error) => {
    logger_1.logger.error('Redis connection error:', error);
});
const getRedisClient = () => {
    return exports.redisConnection;
};
exports.getRedisClient = getRedisClient;
//# sourceMappingURL=redis.js.map