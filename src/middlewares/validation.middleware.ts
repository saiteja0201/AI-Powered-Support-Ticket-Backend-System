import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

export const validateSchema = (
  schema: ZodSchema,
  source: 'BODY' | 'QUERY' | 'PARAMS' | 'body' | 'query' | 'params'
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const sourceUpper = source.toUpperCase();
      let dataToValidate: any;

      if (sourceUpper === 'BODY') {
        dataToValidate = req.body;
      } else if (sourceUpper === 'QUERY') {
        dataToValidate = req.query;
      } else if (sourceUpper === 'PARAMS') {
        dataToValidate = req.params;
      } else {
        dataToValidate = req.body;
      }

      const validatedData = schema.parse(dataToValidate);

      // Replace the request data with the validated/transformed data
      if (sourceUpper === 'BODY') {
        req.body = validatedData;
      } else if (sourceUpper === 'QUERY') {
        req.query = validatedData;
      } else if (sourceUpper === 'PARAMS') {
        req.params = validatedData;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};
