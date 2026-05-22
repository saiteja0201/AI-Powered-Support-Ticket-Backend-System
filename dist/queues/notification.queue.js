"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startNotificationWorker = exports.ticketProcessingQueue = void 0;
const bullmq_1 = require("bullmq");
const redis_1 = require("../config/redis");
const database_1 = require("../config/database");
const ai_service_1 = require("../services/ai.service");
const socket_service_1 = require("../services/socket.service");
const logger_1 = require("../utils/logger");
// Queue Name
const QUEUE_NAME = 'ticket-processing-queue';
// 1. Initialize BullMQ Queue
exports.ticketProcessingQueue = new bullmq_1.Queue(QUEUE_NAME, {
    connection: redis_1.redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 5000,
        },
        removeOnComplete: true,
        removeOnFail: false,
    },
});
logger_1.logger.info(`BullMQ Queue "${QUEUE_NAME}" initialized`);
// 2. Define Job Worker
let worker = null;
const startNotificationWorker = () => {
    if (worker)
        return;
    worker = new bullmq_1.Worker(QUEUE_NAME, async (job) => {
        logger_1.logger.info(`Starting background job ${job.id} of name ${job.name}`);
        try {
            switch (job.name) {
                case 'ticket.created': {
                    const { ticketId, title, description, userId } = job.data;
                    logger_1.logger.info(`Processing AI analysis for created ticket ID: ${ticketId}`);
                    // A. Trigger AI Service to generate category and summary
                    const analysis = await (0, ai_service_1.analyzeTicket)(title, description);
                    logger_1.logger.info(`AI analysis success for Ticket ${ticketId}: Category: ${analysis.category}`);
                    // B. Persist AI updates to Postgres
                    const updatedTicket = await database_1.prisma.ticket.update({
                        where: { id: ticketId },
                        data: {
                            category: analysis.category,
                            summary: analysis.summary,
                        },
                        include: {
                            user: { select: { email: true, role: true } },
                            agent: { select: { email: true, role: true } },
                        },
                    });
                    // C. Emit real-time Socket event
                    (0, socket_service_1.emitTicketUpdate)(userId, 'ticket:ai-enriched', updatedTicket);
                    // D. Stub asynchronous email dispatch
                    logger_1.logger.info(`[EMAIL STUB] Sending confirmation email to User (${updatedTicket.user.email}) for ticket creation. Subject: Ticket #${ticketId} created!`);
                    break;
                }
                case 'ticket.statusUpdated': {
                    const { ticketId, status, previousStatus } = job.data;
                    // Get user email
                    const ticket = await database_1.prisma.ticket.findUnique({
                        where: { id: ticketId },
                        include: { user: { select: { email: true } } },
                    });
                    if (ticket) {
                        logger_1.logger.info(`[EMAIL STUB] Sending status update email to User (${ticket.user.email}). Status updated from "${previousStatus}" to "${status}".`);
                    }
                    break;
                }
                case 'ticket.assigned': {
                    const { ticketId, agentEmail } = job.data;
                    logger_1.logger.info(`[EMAIL STUB] Sending assignment email to Agent (${agentEmail}) for Ticket #${ticketId}.`);
                    break;
                }
                default:
                    logger_1.logger.warn(`Unknown job name: ${job.name}`);
            }
        }
        catch (err) {
            logger_1.logger.error(`Error processing background job ${job.id} (${job.name}):`, err);
            throw err;
        }
    }, {
        connection: redis_1.redisConnection,
        concurrency: 5,
    });
    worker.on('active', (job) => {
        logger_1.logger.info(`Job ${job.id} is active`);
    });
    worker.on('completed', (job) => {
        logger_1.logger.info(`Job ${job.id} completed successfully`);
    });
    worker.on('failed', (job, err) => {
        logger_1.logger.error(`Job ${job?.id} failed:`, err);
    });
    logger_1.logger.info('BullMQ worker started listening for ticket processing events.');
};
exports.startNotificationWorker = startNotificationWorker;
//# sourceMappingURL=notification.queue.js.map