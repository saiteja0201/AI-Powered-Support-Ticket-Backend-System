"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitTicketUpdate = exports.initializeSocket = void 0;
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const constants_1 = require("../config/constants");
const logger_1 = require("../utils/logger");
const client_1 = require("@prisma/client");
let io = null;
/**
 * Initializes the Socket.io server and sets up auth verification
 */
const initializeSocket = (httpServer) => {
    io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: constants_1.CONFIG.CORS_ORIGIN,
            methods: ['GET', 'POST'],
        },
    });
    // Authenticate socket connections
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token || socket.handshake.query?.token;
            if (!token || typeof token !== 'string') {
                return next(new Error('Authentication error: Token not provided'));
            }
            const decoded = jsonwebtoken_1.default.verify(token, constants_1.CONFIG.JWT.SECRET);
            socket.user = decoded;
            next();
        }
        catch (err) {
            logger_1.logger.warn('Socket handshake authentication failed', err);
            next(new Error('Authentication error: Invalid token'));
        }
    });
    // Setup connection logic
    io.on('connection', (socket) => {
        if (!socket.user)
            return;
        const { id, email, role } = socket.user;
        logger_1.logger.info(`Socket client connected: ${email} (${role}) - Socket ID: ${socket.id}`);
        // 1. Join user-specific room
        socket.join(`user:${id}`);
        // 2. Join agents channel if role is ADMIN or AGENT
        if (role === client_1.Role.ADMIN || role === client_1.Role.AGENT) {
            socket.join('agents');
            logger_1.logger.info(`Socket client ${email} joined agent control room`);
        }
        socket.on('disconnect', () => {
            logger_1.logger.info(`Socket client disconnected: ${email}`);
        });
    });
    return io;
};
exports.initializeSocket = initializeSocket;
/**
 * Emits updates to standard user channels and agent channels
 */
const emitTicketUpdate = (userId, eventName, payload) => {
    if (!io) {
        logger_1.logger.warn('Socket.io server not initialized; cannot emit ticket update event.');
        return;
    }
    logger_1.logger.info(`Broadcasting ticket event "${eventName}" to user "${userId}" and agents`);
    // Broadcast to the user room
    io.to(`user:${userId}`).emit(eventName, payload);
    // Broadcast to the agents room
    io.to('agents').emit(eventName, payload);
};
exports.emitTicketUpdate = emitTicketUpdate;
//# sourceMappingURL=socket.service.js.map