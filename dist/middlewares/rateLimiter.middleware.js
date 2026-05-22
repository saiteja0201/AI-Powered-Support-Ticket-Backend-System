"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimiter = void 0;
const express_rate_limit_1 = require("express-rate-limit");
const rate_limit_redis_1 = __importDefault(require("rate-limit-redis"));
const redis_1 = require("../config/redis");
const constants_1 = require("../config/constants");
const logger_1 = require("../utils/logger");
// Setup rate limiter backed by Redis
exports.rateLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: constants_1.CONFIG.RATE_LIMIT.WINDOW_MS, // Default: 15 minutes
    limit: constants_1.CONFIG.RATE_LIMIT.MAX, // Default: 100 requests per IP per window
    standardHeaders: 'draft-7', // combined RateLimit headers
    legacyHeaders: false, // disable X-RateLimit-* headers
    // Redis store configuration
    store: new rate_limit_redis_1.default({
        // @ts-ignore
        sendCommand: (...args) => redis_1.redisConnection.call(args[0], ...args.slice(1)),
    }),
    handler: (req, res) => {
        logger_1.logger.warn(`Rate limit exceeded for IP: ${req.ip} on route: ${req.originalUrl}`);
        res.status(429).json({
            status: 'error',
            message: 'Too many requests from this IP, please try again later.',
        });
    },
});
//# sourceMappingURL=rateLimiter.middleware.js.map