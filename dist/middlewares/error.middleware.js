"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const zod_1 = require("zod");
const errors_1 = require("../utils/errors");
const logger_1 = require("../utils/logger");
const constants_1 = require("../config/constants");
const errorHandler = (err, req, res, 
// eslint-disable-next-line @typescript-eslint/no-unused-vars
next) => {
    logger_1.logger.error(`${err.name}: ${err.message}`, {
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
    });
    // Handle Zod Validation Error
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({
            status: 'error',
            message: 'Validation failed',
            errors: err.errors.map((e) => ({
                field: e.path.join('.'),
                message: e.message,
            })),
        });
        return;
    }
    // Handle Custom Operational AppError
    if (err instanceof errors_1.AppError) {
        res.status(err.statusCode).json({
            status: 'error',
            message: err.message,
        });
        return;
    }
    // Handle Prisma Known/Unknown Errors (e.g. database constraints)
    if (err.name === 'PrismaClientKnownRequestError') {
        res.status(400).json({
            status: 'error',
            message: 'Database operation failed due to constraint violation.',
        });
        return;
    }
    // Handle standard JSON syntax errors
    if (err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err) {
        res.status(400).json({
            status: 'error',
            message: 'Invalid JSON payload format',
        });
        return;
    }
    // Fallback for Unexpected Internal Server Errors
    const isDev = constants_1.CONFIG.NODE_ENV === 'development';
    res.status(500).json({
        status: 'error',
        message: isDev ? err.message : 'An unexpected error occurred on the server',
        ...(isDev && { stack: err.stack }),
    });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=error.middleware.js.map