"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addComment = void 0;
const database_1 = require("../config/database");
const socket_service_1 = require("./socket.service");
const errors_1 = require("../utils/errors");
const client_1 = require("@prisma/client");
/**
 * Appends a new reply/comment to a ticket
 */
const addComment = async (ticketId, input, userId, role) => {
    // 1. Fetch ticket to verify existence and apply access controls
    const ticket = await database_1.prisma.ticket.findUnique({
        where: { id: ticketId },
    });
    if (!ticket) {
        throw new errors_1.NotFoundError('Ticket not found');
    }
    // Access control: Users can only comment on their own tickets
    if (role === client_1.Role.USER && ticket.userId !== userId) {
        throw new errors_1.ForbiddenError('You do not have permission to comment on this ticket');
    }
    // 2. Create the comment in the database
    const comment = await database_1.prisma.comment.create({
        data: {
            body: input.body,
            ticketId: ticketId,
            userId: userId,
        },
        include: {
            user: { select: { id: true, email: true, role: true } },
        },
    });
    // 3. Emit real-time Socket event to alert users of new message
    (0, socket_service_1.emitTicketUpdate)(ticket.userId, 'comment:created', comment);
    return comment;
};
exports.addComment = addComment;
//# sourceMappingURL=comment.service.js.map