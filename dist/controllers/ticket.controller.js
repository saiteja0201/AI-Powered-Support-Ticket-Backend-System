"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const ticket_dto_1 = require("../dtos/ticket.dto");
const ticket_service_1 = require("../services/ticket.service");
const errors_1 = require("../utils/errors");
const client_1 = require("@prisma/client");
const response_1 = require("../utils/response");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const ticketRouter = (0, express_1.Router)();
ticketRouter.post('/', (0, validation_middleware_1.validateSchema)(ticket_dto_1.CreateTicketSchema, 'BODY'), (req, res, next) => {
    (0, response_1.sendApiResponse)(req, res, next, async () => {
        if (!req.user) {
            throw new errors_1.BadRequestError('User details missing from request context');
        }
        const ticket = await (0, ticket_service_1.createTicket)(req.body, req.user.id);
        return (0, response_1.getOkResponse)({ ticket }, 0, 'Ticket created successfully and queued for AI classification', 201);
    });
});
ticketRouter.get('/', (0, validation_middleware_1.validateSchema)(ticket_dto_1.GetTicketsQuerySchema, 'QUERY'), (req, res, next) => {
    (0, response_1.sendApiResponse)(req, res, next, async () => {
        if (!req.user) {
            throw new errors_1.BadRequestError('User details missing from request context');
        }
        const result = await (0, ticket_service_1.getTickets)(req.query, req.user.id, req.user.role);
        return (0, response_1.getOkResponse)(result.data, 0, undefined, 200, result.pagination);
    });
});
ticketRouter.patch('/:id/status', (0, validation_middleware_1.validateSchema)(ticket_dto_1.UpdateTicketStatusSchema, 'BODY'), (req, res, next) => {
    (0, response_1.sendApiResponse)(req, res, next, async () => {
        if (!req.user) {
            throw new errors_1.BadRequestError('User details missing from request context');
        }
        const { id } = req.params;
        const ticket = await (0, ticket_service_1.updateStatus)(id, req.body.status, req.user.id, req.user.role);
        return (0, response_1.getOkResponse)({ ticket }, 0, 'Ticket status updated successfully', 200);
    });
});
ticketRouter.patch('/:id/assign', (0, auth_middleware_1.authorize)(client_1.Role.ADMIN), // Local route validation for admin role check
(0, validation_middleware_1.validateSchema)(ticket_dto_1.AssignAgentSchema, 'BODY'), (req, res, next) => {
    (0, response_1.sendApiResponse)(req, res, next, async () => {
        const { id } = req.params;
        const ticket = await (0, ticket_service_1.assignAgent)(id, req.body.agentId);
        return (0, response_1.getOkResponse)({ ticket }, 0, 'Agent assigned to ticket successfully', 200);
    });
});
exports.default = ticketRouter;
//# sourceMappingURL=ticket.controller.js.map