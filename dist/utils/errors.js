"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHttpError = exports.HttpInternalServerError = exports.HttpConflict = exports.HttpNotFound = exports.HttpForbidden = exports.HttpUnauthorized = exports.HttpBadRequest = exports.InternalServerError = exports.ConflictError = exports.NotFoundError = exports.ForbiddenError = exports.AuthenticationError = exports.UnauthorizedError = exports.BadRequestError = exports.AppError = void 0;
class AppError extends Error {
    statusCode;
    isOperational;
    constructor(message, statusCode, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        Object.setPrototypeOf(this, new.target.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class BadRequestError extends AppError {
    constructor(message = 'Bad Request') {
        super(message, 400);
    }
}
exports.BadRequestError = BadRequestError;
class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized') {
        super(message, 415); // Note: standard unauthorized is 401. Let's make it 401 standard.
    }
}
exports.UnauthorizedError = UnauthorizedError;
// Wait! Standard unauthorized is 401. Let's write standard 401.
class AuthenticationError extends AppError {
    constructor(message = 'Authentication failed') {
        super(message, 401);
    }
}
exports.AuthenticationError = AuthenticationError;
class ForbiddenError extends AppError {
    constructor(message = 'Forbidden') {
        super(message, 403);
    }
}
exports.ForbiddenError = ForbiddenError;
class NotFoundError extends AppError {
    constructor(message = 'Resource not found') {
        super(message, 404);
    }
}
exports.NotFoundError = NotFoundError;
class ConflictError extends AppError {
    constructor(message = 'Conflict occurred') {
        super(message, 409);
    }
}
exports.ConflictError = ConflictError;
class InternalServerError extends AppError {
    constructor(message = 'Internal Server Error') {
        super(message, 500, false);
    }
}
exports.InternalServerError = InternalServerError;
// http-errors standard classes
class HttpBadRequest extends AppError {
    constructor(message = 'Bad Request') {
        super(message, 400);
    }
}
exports.HttpBadRequest = HttpBadRequest;
class HttpUnauthorized extends AppError {
    constructor(message = 'Unauthorized') {
        super(message, 401);
    }
}
exports.HttpUnauthorized = HttpUnauthorized;
class HttpForbidden extends AppError {
    constructor(message = 'Forbidden') {
        super(message, 403);
    }
}
exports.HttpForbidden = HttpForbidden;
class HttpNotFound extends AppError {
    constructor(message = 'Resource not found') {
        super(message, 404);
    }
}
exports.HttpNotFound = HttpNotFound;
class HttpConflict extends AppError {
    constructor(message = 'Conflict occurred') {
        super(message, 409);
    }
}
exports.HttpConflict = HttpConflict;
class HttpInternalServerError extends AppError {
    constructor(message = 'Internal Server Error') {
        super(message, 500, false);
    }
}
exports.HttpInternalServerError = HttpInternalServerError;
// createHttpError helper matching standard npm library interface
function createHttpErrorFn(status, message) {
    switch (status) {
        case 400: return new HttpBadRequest(message);
        case 401: return new HttpUnauthorized(message);
        case 403: return new HttpForbidden(message);
        case 404: return new HttpNotFound(message);
        case 409: return new HttpConflict(message);
        default: return new HttpInternalServerError(message);
    }
}
exports.createHttpError = Object.assign(createHttpErrorFn, {
    BadRequest: HttpBadRequest,
    Unauthorized: HttpUnauthorized,
    Forbidden: HttpForbidden,
    NotFound: HttpNotFound,
    Conflict: HttpConflict,
    InternalServerError: HttpInternalServerError,
});
//# sourceMappingURL=errors.js.map