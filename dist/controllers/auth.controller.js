"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_dto_1 = require("../dtos/auth.dto");
const auth_service_1 = require("../services/auth.service");
const response_1 = require("../utils/response");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const authRouter = (0, express_1.Router)();
authRouter.post('/signup', (0, validation_middleware_1.validateSchema)(auth_dto_1.SignupSchema, 'BODY'), (req, res, next) => {
    (0, response_1.sendApiResponse)(req, res, next, async () => {
        const result = await (0, auth_service_1.signupUser)(req.body);
        return (0, response_1.getOkResponse)(result, 0, 'User registered successfully', 201);
    });
});
authRouter.post('/login', (0, validation_middleware_1.validateSchema)(auth_dto_1.LoginSchema, 'BODY'), (req, res, next) => {
    (0, response_1.sendApiResponse)(req, res, next, async () => {
        const result = await (0, auth_service_1.loginUser)(req.body);
        return (0, response_1.getOkResponse)(result, 0, 'Login successful', 200);
    });
});
exports.default = authRouter;
//# sourceMappingURL=auth.controller.js.map