import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { CONFIG } from '../config/constants';
import { logger } from '../utils/logger';
import { Role } from '@prisma/client';

export interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    role: Role;
  };
}

let io: Server | null = null;

/**
 * Initializes the Socket.io server and sets up auth verification
 */
export const initializeSocket = (httpServer: HttpServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: CONFIG.CORS_ORIGIN,
      methods: ['GET', 'POST'],
    },
  });

  // Authenticate socket connections
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;

      if (!token || typeof token !== 'string') {
        return next(new Error('Authentication error: Token not provided'));
      }

      const decoded = jwt.verify(token, CONFIG.JWT.SECRET) as { id: string; email: string; role: Role };
      socket.user = decoded;
      next();
    } catch (err) {
      logger.warn('Socket handshake authentication failed', err);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  // Setup connection logic
  io.on('connection', (socket: AuthenticatedSocket) => {
    if (!socket.user) return;
    const { id, email, role } = socket.user;

    logger.info(`Socket client connected: ${email} (${role}) - Socket ID: ${socket.id}`);

    // 1. Join user-specific room
    socket.join(`user:${id}`);

    // 2. Join agents channel if role is ADMIN or AGENT
    if (role === Role.ADMIN || role === Role.AGENT) {
      socket.join('agents');
      logger.info(`Socket client ${email} joined agent control room`);
    }

    socket.on('disconnect', () => {
      logger.info(`Socket client disconnected: ${email}`);
    });
  });

  return io;
};

/**
 * Emits updates to standard user channels and agent channels
 */
export const emitTicketUpdate = (userId: string, eventName: string, payload: any): void => {
  if (!io) {
    logger.warn('Socket.io server not initialized; cannot emit ticket update event.');
    return;
  }

  logger.info(`Broadcasting ticket event "${eventName}" to user "${userId}" and agents`);
  
  // Broadcast to the user room
  io.to(`user:${userId}`).emit(eventName, payload);
  
  // Broadcast to the agents room
  io.to('agents').emit(eventName, payload);
};
