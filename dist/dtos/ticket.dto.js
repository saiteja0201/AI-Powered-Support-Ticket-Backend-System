"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetTicketsQuerySchema = exports.CreateCommentSchema = exports.AssignAgentSchema = exports.UpdateTicketStatusSchema = exports.CreateTicketSchema = void 0;
const zod_1 = require("zod");
exports.CreateTicketSchema = zod_1.z.object({
    title: zod_1.z.string().min(3, 'Title must be at least 3 characters long').max(150, 'Title cannot exceed 150 characters'),
    description: zod_1.z.string().min(10, 'Description must be at least 10 characters long'),
    priority: zod_1.z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
});
exports.UpdateTicketStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
});
exports.AssignAgentSchema = zod_1.z.object({
    agentId: zod_1.z.string().uuid('Invalid agent ID format. Must be a valid UUID'),
});
exports.CreateCommentSchema = zod_1.z.object({
    body: zod_1.z.string().min(1, 'Comment body cannot be empty').max(2000, 'Comment body cannot exceed 2000 characters'),
});
exports.GetTicketsQuerySchema = zod_1.z.object({
    page: zod_1.z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)).pipe(zod_1.z.number().min(1).default(1)),
    limit: zod_1.z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)).pipe(zod_1.z.number().min(1).max(100).default(10)),
    status: zod_1.z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
    priority: zod_1.z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    category: zod_1.z.string().optional(),
    agentId: zod_1.z.string().uuid('Invalid agent ID format').optional(),
});
//# sourceMappingURL=ticket.dto.js.map