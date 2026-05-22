import { Response, NextFunction, Router } from 'express';
import { authorize, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { CreateTicketSchema, GetTicketsQuerySchema, UpdateTicketStatusSchema, AssignAgentSchema } from '../dtos/ticket.dto';
import { createTicket, getTickets, updateStatus, assignAgent, getTicketById } from '../services/ticket.service';
import { BadRequestError } from '../utils/errors';
import { Role } from '@prisma/client';
import { sendApiResponse, getOkResponse } from '../utils/response';
import { validateSchema } from '../middlewares/validation.middleware';

const ticketRouter: Router = Router();

ticketRouter.post(
  '/',
  validateSchema(CreateTicketSchema, 'BODY'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      if (!req.user) {
        throw new BadRequestError('User details missing from request context');
      }

      const ticket = await createTicket(req.body, req.user.id);

      return getOkResponse({ ticket }, 0, 'Ticket created successfully and queued for AI classification', 201);
    });
  }
);

ticketRouter.get(
  '/',
  validateSchema(GetTicketsQuerySchema, 'QUERY'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      if (!req.user) {
        throw new BadRequestError('User details missing from request context');
      }

      const result = await getTickets(req.query as any, req.user.id, req.user.role);

      return getOkResponse(result.data, 0, undefined, 200, result.pagination);
    });
  }
);

ticketRouter.get(
  '/:id',
  (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      if (!req.user) {
        throw new BadRequestError('User details missing from request context');
      }

      const ticket = await getTicketById(req.params.id, req.user.id, req.user.role);

      return getOkResponse({ ticket }, 0, undefined, 200);
    });
  }
);

ticketRouter.patch(
  '/:id/status',
  validateSchema(UpdateTicketStatusSchema, 'BODY'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      if (!req.user) {
        throw new BadRequestError('User details missing from request context');
      }

      const { id } = req.params;
      const ticket = await updateStatus(id, req.body.status, req.user.id, req.user.role);

      return getOkResponse({ ticket }, 0, 'Ticket status updated successfully', 200);
    });
  }
);

ticketRouter.patch(
  '/:id/assign',
  authorize(Role.ADMIN), // Local route validation for admin role check
  validateSchema(AssignAgentSchema, 'BODY'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    sendApiResponse(req, res, next, async () => {
      const { id } = req.params;
      const ticket = await assignAgent(id, req.body.agentId);

      return getOkResponse({ ticket }, 0, 'Agent assigned to ticket successfully', 200);
    });
  }
);

export default ticketRouter;
