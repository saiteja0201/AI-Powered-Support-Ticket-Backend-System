import { prisma } from '../config/database';
import { ticketProcessingQueue } from '../queues/notification.queue';
import { emitTicketUpdate } from './socket.service';
import { CreateTicketInput, GetTicketsQueryInput } from '../dtos/ticket.dto';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors';
import { Ticket, TicketStatus, TicketPriority, Role } from '@prisma/client';

export interface PaginatedTickets {
  data: Ticket[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Creates a new support ticket
 */
export const createTicket = async (input: CreateTicketInput, userId: string): Promise<Ticket> => {
  const ticket = await prisma.ticket.create({
    data: {
      title: input.title,
      description: input.description,
      priority: input.priority || TicketPriority.MEDIUM,
      userId: userId,
      status: TicketStatus.OPEN,
    },
    include: {
      user: { select: { email: true, role: true } },
    },
  });

  // 1. Emit Socket update (ticket created status)
  emitTicketUpdate(userId, 'ticket:created', ticket);

  // 2. Queue AI Analysis & notification job in background (BullMQ)
  await ticketProcessingQueue.add('ticket.created', {
    ticketId: ticket.id,
    title: ticket.title,
    description: ticket.description,
    userId: userId,
  });

  return ticket;
};

/**
 * Updates the status of a ticket
 */
export const updateStatus = async (
  ticketId: string,
  status: TicketStatus,
  userId: string,
  role: Role
): Promise<Ticket> => {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
  });

  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  // Access control: USERS can only close or update their own tickets
  if (role === Role.USER && ticket.userId !== userId) {
    throw new ForbiddenError('You are not authorized to update this ticket status');
  }

  const updatedTicket = await prisma.ticket.update({
    where: { id: ticketId },
    data: { status },
    include: {
      user: { select: { email: true, role: true } },
      agent: { select: { email: true, role: true } },
    },
  });

  // 1. Emit real-time Socket event
  emitTicketUpdate(ticket.userId, 'ticket:status-updated', updatedTicket);

  // 2. Queue background email notification dispatch
  await ticketProcessingQueue.add('ticket.statusUpdated', {
    ticketId: updatedTicket.id,
    userId: ticket.userId,
    status,
    previousStatus: ticket.status,
  });

  return updatedTicket;
};

/**
 * Assigns an agent to a ticket (Restricted to Admin/Agent roles)
 */
export const assignAgent = async (ticketId: string, agentId: string): Promise<Ticket> => {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
  });

  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  // Verify agent user exists and has ADMIN or AGENT role
  const agent = await prisma.user.findUnique({
    where: { id: agentId },
  });

  if (!agent) {
    throw new NotFoundError('Target agent user not found');
  }

  if (agent.role === Role.USER) {
    throw new BadRequestError('Cannot assign a ticket to a user with USER role. Agent must be an AGENT or ADMIN');
  }

  const updatedTicket = await prisma.ticket.update({
    where: { id: ticketId },
    data: { agentId },
    include: {
      user: { select: { email: true, role: true } },
      agent: { select: { email: true, role: true } },
    },
  });

  // 1. Emit real-time Socket event
  emitTicketUpdate(ticket.userId, 'ticket:assigned', updatedTicket);

  // 2. Queue background email notification dispatch
  await ticketProcessingQueue.add('ticket.assigned', {
    ticketId: updatedTicket.id,
    userId: ticket.userId,
    agentId: agentId,
    agentEmail: agent.email,
  });

  return updatedTicket;
};

/**
 * Retrieves a paginated, filtered list of tickets
 */
export const getTickets = async (
  query: GetTicketsQueryInput,
  userId: string,
  role: Role
): Promise<PaginatedTickets> => {
  const { page, limit, status, priority, category, agentId } = query;
  const skip = (page - 1) * limit;

  // Build Prisma query filter object
  const filter: any = {};

  // Access control: USERs can only see their own tickets
  if (role === Role.USER) {
    filter.userId = userId;
  } else {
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
    prisma.ticket.count({ where: filter }),
    prisma.ticket.findMany({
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

/**
 * Retrieves a single ticket by ID with associated users and comments
 */
export const getTicketById = async (
  ticketId: string,
  userId: string,
  role: Role
): Promise<Ticket & { user: any; agent: any; comments: any[] }> => {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      user: { select: { id: true, email: true, role: true } },
      agent: { select: { id: true, email: true, role: true } },
      comments: {
        include: {
          user: { select: { id: true, email: true, role: true } },
        },
        orderBy: { created_at: 'asc' },
      },
    },
  });

  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  // Access control: User can only see their own tickets. Agent/Admin can see all.
  if (role === Role.USER && ticket.userId !== userId) {
    throw new ForbiddenError('You are not authorized to view this ticket');
  }

  return ticket as any;
};

