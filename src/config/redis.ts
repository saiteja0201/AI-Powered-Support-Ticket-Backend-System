import Redis from 'ioredis';
import { CONFIG } from './constants';
import { logger } from '../utils/logger';

const redisConfig = {
  host: CONFIG.REDIS.HOST,
  port: CONFIG.REDIS.PORT,
  password: CONFIG.REDIS.PASSWORD,
  maxRetriesPerRequest: null, // BullMQ requirement
};

export const redisConnection = new Redis(redisConfig);

redisConnection.on('connect', () => {
  logger.info(`Successfully connected to Redis at ${CONFIG.REDIS.HOST}:${CONFIG.REDIS.PORT}`);
});

redisConnection.on('error', (error) => {
  logger.error('Redis connection error:', error);
});

export const getRedisClient = (): Redis => {
  return redisConnection;
};
