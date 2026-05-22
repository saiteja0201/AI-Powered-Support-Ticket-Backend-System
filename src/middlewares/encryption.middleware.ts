import { Request, Response, NextFunction } from 'express';

export const encryptionMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const apiResponse = res.locals.apiResponse;
  if (!apiResponse) {
    next();
    return;
  }

  // In the future, encryption of the response body will happen here.
  // Currently, it writes the status and sends the response payload back to the client.
  res.status(apiResponse.statusCode).json(apiResponse.body);
};

export const decryptionMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // In the future, decryption of the request body/query/params will happen here.
  next();
};
