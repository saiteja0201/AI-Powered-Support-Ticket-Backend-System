"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const constants_1 = require("./config/constants");
const logging_middleware_1 = require("./middlewares/logging.middleware");
const rateLimiter_middleware_1 = require("./middlewares/rateLimiter.middleware");
const error_middleware_1 = require("./middlewares/error.middleware");
const auth_middleware_1 = require("./middlewares/auth.middleware");
const encryption_middleware_1 = require("./middlewares/encryption.middleware");
const auth_controller_1 = __importDefault(require("./controllers/auth.controller"));
const ticket_controller_1 = __importDefault(require("./controllers/ticket.controller"));
const comment_controller_1 = __importDefault(require("./controllers/comment.controller"));
const errors_1 = require("./utils/errors");
const app = (0, express_1.default)();
// 1. Apply Global Security & Parsing Middlewares
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({ origin: constants_1.CONFIG.CORS_ORIGIN }));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// 2. Request Logging & Global Rate Limiting
app.use(logging_middleware_1.requestLogger);
app.use('/api/', rateLimiter_middleware_1.rateLimiter);
// 3. Status/Health Endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date() });
});
// ==========================================
//             ROUTES MAPPING
// ==========================================
// Mount modular sub-routers with route-level middleware in app.use parameters
app.use('/api/auth', encryption_middleware_1.decryptionMiddleware, auth_controller_1.default, encryption_middleware_1.encryptionMiddleware);
app.use('/api/tickets', auth_middleware_1.protect, encryption_middleware_1.decryptionMiddleware, ticket_controller_1.default, encryption_middleware_1.encryptionMiddleware);
app.use('/api/comments', auth_middleware_1.protect, encryption_middleware_1.decryptionMiddleware, comment_controller_1.default, encryption_middleware_1.encryptionMiddleware);
// ==========================================
//           ERROR & FALLBACKS
// ==========================================
// 5. Catch-All Route for Unhandled Resources
app.use((req, res, next) => {
    next(new errors_1.NotFoundError(`Resource not found: ${req.method} ${req.originalUrl}`));
});
// 6. Global Exception & Error Handler
app.use(error_middleware_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map