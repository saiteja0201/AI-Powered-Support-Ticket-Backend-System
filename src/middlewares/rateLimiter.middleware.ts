import { rateLimit } from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { redisConnection } from '../config/redis';
import { CONFIG } from '../config/constants';
import { logger } from '../utils/logger';

// Setup rate limiter backed by Redis
export const rateLimiter = rateLimit({
  windowMs: CONFIG.RATE_LIMIT.WINDOW_MS, // Default: 15 minutes
  limit: CONFIG.RATE_LIMIT.MAX, // Default: 100 requests per IP per window
  standardHeaders: 'draft-7', // combined RateLimit headers
  legacyHeaders: false, // disable X-RateLimit-* headers
  
  // Redis store configuration
  store: new RedisStore({
    // @ts-ignore
    sendCommand: (...args: string[]) => redisConnection.call(args[0], ...args.slice(1)),
  }),

  handler: (req, res) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip} on route: ${req.originalUrl}`);
    res.status(429).json({
      status: 'error',
      message: 'Too many requests from this IP, please try again later.',
    });
  },
});
