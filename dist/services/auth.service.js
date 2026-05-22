"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginUser = exports.signupUser = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const errors_1 = require("../utils/errors");
const constants_1 = require("../config/constants");
/**
 * Signs a standard JWT with user details
 */
const generateToken = (user) => {
    return jsonwebtoken_1.default.sign({
        id: user.id,
        email: user.email,
        role: user.role,
    }, constants_1.CONFIG.JWT.SECRET, {
        expiresIn: constants_1.CONFIG.JWT.EXPIRES_IN,
    });
};
/**
 * Registers a new user
 */
const signupUser = async (input) => {
    const existingUser = await database_1.prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
    });
    if (existingUser) {
        throw new errors_1.ConflictError('A user with this email address already exists');
    }
    const salt = await bcryptjs_1.default.genSalt(10);
    const passwordHash = await bcryptjs_1.default.hash(input.password, salt);
    const newUser = await database_1.prisma.user.create({
        data: {
            email: input.email.toLowerCase(),
            password_hash: passwordHash,
            role: input.role,
        },
    });
    // Remove password_hash from the returned response
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password_hash, ...userResponse } = newUser;
    const token = generateToken(newUser);
    return {
        user: userResponse,
        token,
    };
};
exports.signupUser = signupUser;
/**
 * Logs in an existing user
 */
const loginUser = async (input) => {
    const user = await database_1.prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
    });
    if (!user) {
        throw new errors_1.AuthenticationError('Invalid email or password credentials');
    }
    const isMatch = await bcryptjs_1.default.compare(input.password, user.password_hash);
    if (!isMatch) {
        throw new errors_1.AuthenticationError('Invalid email or password credentials');
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password_hash, ...userResponse } = user;
    const token = generateToken(user);
    return {
        user: userResponse,
        token,
    };
};
exports.loginUser = loginUser;
//# sourceMappingURL=auth.service.js.map