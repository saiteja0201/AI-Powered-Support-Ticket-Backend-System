import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from './errors';
import { logger } from './logger';
import { CONFIG } from '../config/constants';

export interface ApiResponse {
  statusCode: number;
  body: {
    status: 'success' | 'error';
    responseCode?: number;
    message?: string;
    data?: any;
    pagination?: any;
    errors?: any;
  };
}

export const getOkResponse = (
  data: any,
  responseCode = 0,
  message?: string,
  statusCode = 200,
  pagination?: any
): ApiResponse => {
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

export const getErrorResponse = (err: any): ApiResponse => {
  // Log the error
  logger.error(`${err.name || 'Error'}: ${err.message}`, {
    stack: err.stack,
  });

  // Handle Zod Validation Error
  if (err instanceof ZodError) {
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
  if (err instanceof AppError) {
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
  if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400 && 'body' in err) {
    return {
      statusCode: 400,
      body: {
        status: 'error',
        message: 'Invalid JSON payload format',
      },
    };
  }

  // Fallback for Unexpected Internal Server Errors
  const isDev = CONFIG.NODE_ENV === 'development';
  return {
    statusCode: 500,
    body: {
      status: 'error',
      message: isDev ? err.message : 'An unexpected error occurred on the server',
      ...(isDev && { stack: err.stack }),
    },
  };
};

export const sendApiResponse = (
  req: Request,
  res: Response,
  next: NextFunction,
  cb: (req: Request, res: Response, next: NextFunction) => Promise<ApiResponse>
) => {
  cb(req, res, next)
    .then((apiResponse) => {
      res.locals.apiResponse = apiResponse; // Store response in res.locals
      // Do not send the response here, encryption middleware will handle it
      next(); // Call next to continue to the middleware
    })
    .catch((err) => {
      logger.info(`Error Block`);
      const errResponse = getErrorResponse(err);
      res.locals.apiResponse = errResponse; // Store error response in res.locals
      // Do not send the response here, encryption middleware will handle it
      next(); // call to the next middleware
    });
};
