import { Queue, Worker, Job } from 'bullmq';
import { redisConnection } from '../config/redis';
import { prisma } from '../config/database';
import { analyzeTicket } from '../services/ai.service';
import { emitTicketUpdate } from '../services/socket.service';
import { logger } from '../utils/logger';

// Queue Name
const QUEUE_NAME = 'ticket-processing-queue';

// 1. Initialize BullMQ Queue
export const ticketProcessingQueue = new Queue(QUEUE_NAME, {
  connection: redisConnection,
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

logger.info(`BullMQ Queue "${QUEUE_NAME}" initialized`);

// Job Payload Interfaces
interface BaseJobPayload {
  ticketId: string;
}

interface TicketCreatedPayload extends BaseJobPayload {
  title: string;
  description: string;
  userId: string;
}

interface TicketUpdatedPayload extends BaseJobPayload {
  userId: string;
  status: string;
  previousStatus: string;
}

interface TicketAssignedPayload extends BaseJobPayload {
  userId: string;
  agentId: string;
  agentEmail: string;
}

// 2. Define Job Worker
let worker: Worker | null = null;

export const startNotificationWorker = (): void => {
  if (worker) return;

  worker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
      logger.info(`Starting background job ${job.id} of name ${job.name}`);

      try {
        switch (job.name) {
          case 'ticket.created': {
            const { ticketId, title, description, userId } = job.data as TicketCreatedPayload;
            logger.info(`Processing AI analysis for created ticket ID: ${ticketId}`);

            // A. Trigger AI Service to generate category and summary
            const analysis = await analyzeTicket(title, description);
            logger.info(`AI analysis success for Ticket ${ticketId}: Category: ${analysis.category}`);

            // B. Persist AI updates to Postgres
            const updatedTicket = await prisma.ticket.update({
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
            emitTicketUpdate(userId, 'ticket:ai-enriched', updatedTicket);

            // D. Stub asynchronous email dispatch
            logger.info(`[EMAIL STUB] Sending confirmation email to User (${updatedTicket.user.email}) for ticket creation. Subject: Ticket #${ticketId} created!`);
            break;
          }

          case 'ticket.statusUpdated': {
            const { ticketId, status, previousStatus } = job.data as TicketUpdatedPayload;
            
            // Get user email
            const ticket = await prisma.ticket.findUnique({
              where: { id: ticketId },
              include: { user: { select: { email: true } } },
            });

            if (ticket) {
              logger.info(`[EMAIL STUB] Sending status update email to User (${ticket.user.email}). Status updated from "${previousStatus}" to "${status}".`);
            }
            break;
          }

          case 'ticket.assigned': {
            const { ticketId, agentEmail } = job.data as TicketAssignedPayload;
            logger.info(`[EMAIL STUB] Sending assignment email to Agent (${agentEmail}) for Ticket #${ticketId}.`);
            break;
          }

          default:
            logger.warn(`Unknown job name: ${job.name}`);
        }
      } catch (err) {
        logger.error(`Error processing background job ${job.id} (${job.name}):`, err);
        throw err;
      }
    },
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );

  worker.on('active', (job) => {
    logger.info(`Job ${job.id} is active`);
  });

  worker.on('completed', (job) => {
    logger.info(`Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Job ${job?.id} failed:`, err);
  });

  logger.info('BullMQ worker started listening for ticket processing events.');
};
