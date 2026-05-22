"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendApiResponse = exports.getErrorResponse = exports.getOkResponse = void 0;
const zod_1 = require("zod");
const errors_1 = require("./errors");
const logger_1 = require("./logger");
const constants_1 = require("../config/constants");
const getOkResponse = (data, responseCode = 0, message, statusCode = 200, pagination) => {
    return {
        statusCode,
        body: {
            status: 'success',
            responseCode,
            message,
            data,
            ...(pagination && { pagination }),
        },
    };
};
exports.getOkResponse = getOkResponse;
const getErrorResponse = (err) => {
    // Log the error
    logger_1.logger.error(`${err.name || 'Error'}: ${err.message}`, {
        stack: err.stack,
    });
    // Handle Zod Validation Error
    if (err instanceof zod_1.ZodError) {
        return {
            statusCode: 400,
            body: {
                status: 'error',
                message: 'Validation failed',
                errors: err.errors.map((e) => ({
                    field: e.path.join('.'),
                    message: e.message,
                })),
            },
        };
    }
    // Handle Custom Operational AppError
    if (err instanceof errors_1.AppError) {
        return {
            statusCode: err.statusCode,
            body: {
                status: 'error',
                message: err.message,
            },
        };
    }
    // Handle Prisma Known/Unknown Errors
    if (err && err.name === 'PrismaClientKnownRequestError') {
        return {
            statusCode: 400,
            body: {
                status: 'error',
                message: 'Database operation failed due to constraint violation.',
            },
        };
    }
    // Handle standard JSON syntax errors
    if (err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err) {
        return {
            statusCode: 400,
            body: {
                status: 'error',
                message: 'Invalid JSON payload format',
            },
        };
    }
    // Fallback for Unexpected Internal Server Errors
    const isDev = constants_1.CONFIG.NODE_ENV === 'development';
    return {
        statusCode: 500,
        body: {
            status: 'error',
            message: isDev ? err.message : 'An unexpected error occurred on the server',
            ...(isDev && { stack: err.stack }),
        },
    };
};
exports.getErrorResponse = getErrorResponse;
const sendApiResponse = (req, res, next, cb) => {
    cb(req, res, next)
        .then((apiResponse) => {
        res.locals.apiResponse = apiResponse; // Store response in res.locals
        // Do not send the response here, encryption middleware will handle it
        next(); // Call next to continue to the middleware
    })
        .catch((err) => {
        logger_1.logger.info(`Error Block`);
        const errResponse = (0, exports.getErrorResponse)(err);
        res.locals.apiResponse = errResponse; // Store error response in res.locals
        // Do not send the response here, encryption middleware will handle it
        next(); // call to the next middleware
    });
};
exports.sendApiResponse = sendApiResponse;
//# sourceMappingURL=response.js.map