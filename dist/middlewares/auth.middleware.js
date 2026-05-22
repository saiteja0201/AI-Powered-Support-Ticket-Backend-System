"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = exports.protect = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const constants_1 = require("../config/constants");
const database_1 = require("../config/database");
const errors_1 = require("../utils/errors");
const protect = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }
        if (!token) {
            throw new errors_1.AuthenticationError('You are not logged in. Please provide a Bearer token');
        }
        // Verify token
        let decoded;
        try {
            decoded = jsonwebtoken_1.default.verify(token, constants_1.CONFIG.JWT.SECRET);
        }
        catch (err) {
            throw new errors_1.AuthenticationError('Invalid or expired authentication token');
        }
        // Find user
        const user = await database_1.prisma.user.findUnique({
            where: { id: decoded.id },
        });
        if (!user) {
            throw new errors_1.AuthenticationError('The user belonging to this token no longer exists');
        }
        // Grant access
        req.user = user;
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.protect = protect;
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new errors_1.AuthenticationError('Authentication required'));
        }
        if (!roles.includes(req.user.role)) {
            return next(new errors_1.ForbiddenError('You do not have permission to perform this action'));
        }
        next();
    };
};
exports.authorize = authorize;
//# sourceMappingURL=auth.middleware.js.map