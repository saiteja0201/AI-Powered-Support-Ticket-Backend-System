import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { CONFIG } from './config/constants';
import { requestLogger } from './middlewares/logging.middleware';
import { rateLimiter } from './middlewares/rateLimiter.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { protect } from './middlewares/auth.middleware';
import { decryptionMiddleware, encryptionMiddleware } from './middlewares/encryption.middleware';
import authRouter from './controllers/auth.controller';
import ticketRouter from './controllers/ticket.controller';
import commentRouter from './controllers/comment.controller';
import { NotFoundError } from './utils/errors';

const app: Express = express();

// 1. Apply Global Security & Parsing Middlewares
app.use(helmet());
app.use(cors({ origin: CONFIG.CORS_ORIGIN }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Request Logging & Global Rate Limiting
app.use(requestLogger);
app.use('/api/', rateLimiter);

// 3. Status/Health Endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// ==========================================
//             ROUTES MAPPING
// ==========================================

// Mount modular sub-routers with route-level middleware in app.use parameters
app.use('/api/auth', decryptionMiddleware, authRouter, encryptionMiddleware);
app.use('/api/tickets', protect, decryptionMiddleware, ticketRouter, encryptionMiddleware);
app.use('/api/comments', protect, decryptionMiddleware, commentRouter, encryptionMiddleware);

// ==========================================
//           ERROR & FALLBACKS
// ==========================================

// 5. Catch-All Route for Unhandled Resources
app.use((req: Request, res: Response, next) => {
  next(new NotFoundError(`Resource not found: ${req.method} ${req.originalUrl}`));
});

// 6. Global Exception & Error Handler
app.use(errorHandler);

export default app;
