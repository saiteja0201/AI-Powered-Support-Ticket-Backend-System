import { Request, Response, NextFunction, Router } from 'express';
import { SignupSchema, LoginSchema } from '../dtos/auth.dto';
import { signupUser, loginUser } from '../services/auth.service';
import { sendApiResponse, getOkResponse } from '../utils/response';
import { validateSchema } from '../middlewares/validation.middleware';
import { prisma } from '../config/database';
import { Role } from '@prisma/client';
import { protect } from '../middlewares/auth.middleware';

const authRouter: Router = Router();

authRouter.post(
  '/signup',
  validateSchema(SignupSchema, 'BODY'),
  (req: Request, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      const result = await signupUser(req.body);
      return getOkResponse(result, 0, 'User registered successfully', 201);
    });
  }
);

authRouter.post(
  '/login',
  validateSchema(LoginSchema, 'BODY'),
  (req: Request, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      const result = await loginUser(req.body);
      return getOkResponse(result, 0, 'Login successful', 200);
    });
  }
);

authRouter.get(
  '/agents',
  protect,
  (req: Request, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      const agents = await prisma.user.findMany({
        where: {
          role: { in: [Role.ADMIN, Role.AGENT] },
        },
        select: {
          id: true,
          email: true,
          role: true,
        },
      });
      return getOkResponse({ agents }, 0, undefined, 200);
    });
  }
);

export default authRouter;
