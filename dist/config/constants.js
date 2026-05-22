"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONFIG = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables
dotenv_1.default.config();
exports.CONFIG = {
    PORT: parseInt(process.env.PORT || '5000', 10),
    NODE_ENV: process.env.NODE_ENV || 'development',
    CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
    DATABASE: {
        URL: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/support_tickets?schema=public',
    },
    REDIS: {
        HOST: process.env.REDIS_HOST || 'localhost',
        PORT: parseInt(process.env.REDIS_PORT || '6379', 10),
        PASSWORD: process.env.REDIS_PASSWORD || undefined,
    },
    JWT: {
        SECRET: process.env.JWT_SECRET || 'local_development_jwt_secret_key_extremely_long_and_secure',
        EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    },
    RATE_LIMIT: {
        WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 mins
        MAX: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    },
    AI: {
        GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
        OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
        GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
        OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    }
};
//# sourceMappingURL=constants.js.map