"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTickets = exports.assignAgent = exports.updateStatus = exports.createTicket = void 0;
const database_1 = require("../config/database");
const notification_queue_1 = require("../queues/notification.queue");
const socket_service_1 = require("./socket.service");
const errors_1 = require("../utils/errors");
const client_1 = require("@prisma/client");
/**
 * Creates a new support ticket
 */
const createTicket = async (input, userId) => {
    const ticket = await database_1.prisma.ticket.create({
        data: {
            title: input.title,
            description: input.description,
            priority: input.priority || client_1.TicketPriority.MEDIUM,
            userId: userId,
            status: client_1.TicketStatus.OPEN,
        },
        include: {
            user: { select: { email: true, role: true } },
        },
    });
    // 1. Emit Socket update (ticket created status)
    (0, socket_service_1.emitTicketUpdate)(userId, 'ticket:created', ticket);
    // 2. Queue AI Analysis & notification job in background (BullMQ)
    await notification_queue_1.ticketProcessingQueue.add('ticket.created', {
        ticketId: ticket.id,
        title: ticket.title,
        description: ticket.description,
        userId: userId,
    });
    return ticket;
};
exports.createTicket = createTicket;
/**
 * Updates the status of a ticket
 */
const updateStatus = async (ticketId, status, userId, role) => {
    const ticket = await database_1.prisma.ticket.findUnique({
        where: { id: ticketId },
    });
    if (!ticket) {
        throw new errors_1.NotFoundError('Ticket not found');
    }
    // Access control: USERS can only close or update their own tickets
    if (role === client_1.Role.USER && ticket.userId !== userId) {
        throw new errors_1.ForbiddenError('You are not authorized to update this ticket status');
    }
    const updatedTicket = await database_1.prisma.ticket.update({
        where: { id: ticketId },
        data: { status },
        include: {
            user: { select: { email: true, role: true } },
            agent: { select: { email: true, role: true } },
        },
    });
    // 1. Emit real-time Socket event
    (0, socket_service_1.emitTicketUpdate)(ticket.userId, 'ticket:status-updated', updatedTicket);
    // 2. Queue background email notification dispatch
    await notification_queue_1.ticketProcessingQueue.add('ticket.statusUpdated', {
        ticketId: updatedTicket.id,
        userId: ticket.userId,
        status,
        previousStatus: ticket.status,
    });
    return updatedTicket;
};
exports.updateStatus = updateStatus;
/**
 * Assigns an agent to a ticket (Restricted to Admin/Agent roles)
 */
const assignAgent = async (ticketId, agentId) => {
    const ticket = await database_1.prisma.ticket.findUnique({
        where: { id: ticketId },
    });
    if (!ticket) {
        throw new errors_1.NotFoundError('Ticket not found');
    }
    // Verify agent user exists and has ADMIN or AGENT role
    const agent = await database_1.prisma.user.findUnique({
        where: { id: agentId },
    });
    if (!agent) {
        throw new errors_1.NotFoundError('Target agent user not found');
    }
    if (agent.role === client_1.Role.USER) {
        throw new errors_1.BadRequestError('Cannot assign a ticket to a user with USER role. Agent must be an AGENT or ADMIN');
    }
    const updatedTicket = await database_1.prisma.ticket.update({
        where: { id: ticketId },
        data: { agentId },
        include: {
            user: { select: { email: true, role: true } },
            agent: { select: { email: true, role: true } },
        },
    });
    // 1. Emit real-time Socket event
    (0, socket_service_1.emitTicketUpdate)(ticket.userId, 'ticket:assigned', updatedTicket);
    // 2. Queue background email notification dispatch
    await notification_queue_1.ticketProcessingQueue.add('ticket.assigned', {
        ticketId: updatedTicket.id,
        userId: ticket.userId,
        agentId: agentId,
        agentEmail: agent.email,
    });
    return updatedTicket;
};
exports.assignAgent = assignAgent;
/**
 * Retrieves a paginated, filtered list of tickets
 */
const getTickets = async (query, userId, role) => {
    const { page, limit, status, priority, category, agentId } = query;
    const skip = (page - 1) * limit;
    // Build Prisma query filter object
    const filter = {};
    // Access control: USERs can only see their own tickets
    if (role === client_1.Role.USER) {
        filter.userId = userId;
    }
    else {
        // ADMINs or AGENTs can optionally filter by agentId or userId
        if (agentId) {
            filter.agentId = agentId;
        }
    }
    // Add optional status/priority/category filters
    if (status) {
        filter.status = status;
    }
    if (priority) {
        filter.priority = priority;
    }
    if (category) {
        filter.category = {
            equals: category,
            mode: 'insensitive', // Case-insensitive matching
        };
    }
    // Execute paginated queries in parallel
    const [total, data] = await Promise.all([
        database_1.prisma.ticket.count({ where: filter }),
        database_1.prisma.ticket.findMany({
            where: filter,
            orderBy: { created_at: 'desc' },
            skip,
            take: limit,
            include: {
                user: { select: { id: true, email: true, role: true } },
                agent: { select: { id: true, email: true, role: true } },
            },
        }),
    ]);
    const totalPages = Math.ceil(total / limit);
    return {
        data,
        pagination: {
            total,
            page,
            limit,
            totalPages,
        },
    };
};
exports.getTickets = getTickets;
//# sourceMappingURL=ticket.service.js.map