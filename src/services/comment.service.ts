import { prisma } from '../config/database';
import { emitTicketUpdate } from './socket.service';
import { CreateCommentInput } from '../dtos/ticket.dto';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { Comment, Role } from '@prisma/client';

/**
 * Appends a new reply/comment to a ticket
 */
export const addComment = async (
  ticketId: string,
  input: CreateCommentInput,
  userId: string,
  role: Role
): Promise<Comment> => {
  // 1. Fetch ticket to verify existence and apply access controls
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
  });

  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  // Access control: Users can only comment on their own tickets
  if (role === Role.USER && ticket.userId !== userId) {
    throw new ForbiddenError('You do not have permission to comment on this ticket');
  }

  // 2. Create the comment in the database
  const comment = await prisma.comment.create({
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
  emitTicketUpdate(ticket.userId, 'comment:created', comment);

  return comment;
};
