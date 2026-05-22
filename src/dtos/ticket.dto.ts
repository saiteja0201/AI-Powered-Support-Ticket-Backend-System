import { z } from 'zod';

export const CreateTicketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters long').max(150, 'Title cannot exceed 150 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters long'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
});

export const UpdateTicketStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
});

export const AssignAgentSchema = z.object({
  agentId: z.string().uuid('Invalid agent ID format. Must be a valid UUID'),
});

export const CreateCommentSchema = z.object({
  body: z.string().min(1, 'Comment body cannot be empty').max(2000, 'Comment body cannot exceed 2000 characters'),
});

export const GetTicketsQuerySchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)).pipe(z.number().min(1).default(1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)).pipe(z.number().min(1).max(100).default(10)),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  category: z.string().optional(),
  agentId: z.string().uuid('Invalid agent ID format').optional(),
});

export type CreateTicketInput = z.infer<typeof CreateTicketSchema>;
export type UpdateTicketStatusInput = z.infer<typeof UpdateTicketStatusSchema>;
export type AssignAgentInput = z.infer<typeof AssignAgentSchema>;
export type CreateCommentInput = z.infer<typeof CreateCommentSchema>;
export type GetTicketsQueryInput = z.infer<typeof GetTicketsQuerySchema>;
