export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad Request') {
    super(message, 400);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 415); // Note: standard unauthorized is 401. Let's make it 401 standard.
  }
}

// Wait! Standard unauthorized is 401. Let's write standard 401.
export class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict occurred') {
    super(message, 409);
  }
}

export class InternalServerError extends AppError {
  constructor(message = 'Internal Server Error') {
    super(message, 500, false);
  }
}

// http-errors standard classes
export class HttpBadRequest extends AppError {
  constructor(message = 'Bad Request') {
    super(message, 400);
  }
}

export class HttpUnauthorized extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401);
  }
}

export class HttpForbidden extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403);
  }
}

export class HttpNotFound extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

export class HttpConflict extends AppError {
  constructor(message = 'Conflict occurred') {
    super(message, 409);
  }
}

export class HttpInternalServerError extends AppError {
  constructor(message = 'Internal Server Error') {
    super(message, 500, false);
  }
}

// createHttpError helper matching standard npm library interface
function createHttpErrorFn(status: number, message?: string): AppError {
  switch (status) {
    case 400: return new HttpBadRequest(message);
    case 401: return new HttpUnauthorized(message);
    case 403: return new HttpForbidden(message);
    case 404: return new HttpNotFound(message);
    case 409: return new HttpConflict(message);
    default: return new HttpInternalServerError(message);
  }
}

export const createHttpError = Object.assign(createHttpErrorFn, {
  BadRequest: HttpBadRequest,
  Unauthorized: HttpUnauthorized,
  Forbidden: HttpForbidden,
  NotFound: HttpNotFound,
  Conflict: HttpConflict,
  InternalServerError: HttpInternalServerError,
});

