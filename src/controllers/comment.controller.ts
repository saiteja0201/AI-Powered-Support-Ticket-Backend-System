import { Response, NextFunction, Router } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { CreateCommentSchema } from '../dtos/ticket.dto';
import { addComment } from '../services/comment.service';
import { BadRequestError } from '../utils/errors';
import { sendApiResponse, getOkResponse } from '../utils/response';
import { validateSchema } from '../middlewares/validation.middleware';

const commentRouter: Router = Router();

commentRouter.post(
  '/:id/comments',
  validateSchema(CreateCommentSchema, 'BODY'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      if (!req.user) {
        throw new BadRequestError('User details missing from request context');
      }

      const { id } = req.params;
      const comment = await addComment(id, req.body, req.user.id, req.user.role);

      return getOkResponse({ comment }, 0, 'Comment added successfully', 201);
    });
  }
);

export default commentRouter;
