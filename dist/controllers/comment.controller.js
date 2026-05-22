"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ticket_dto_1 = require("../dtos/ticket.dto");
const comment_service_1 = require("../services/comment.service");
const errors_1 = require("../utils/errors");
const response_1 = require("../utils/response");
const validation_middleware_1 = require("../middlewares/validation.middleware");
const commentRouter = (0, express_1.Router)();
commentRouter.post('/:id/comments', (0, validation_middleware_1.validateSchema)(ticket_dto_1.CreateCommentSchema, 'BODY'), (req, res, next) => {
    (0, response_1.sendApiResponse)(req, res, next, async () => {
        if (!req.user) {
            throw new errors_1.BadRequestError('User details missing from request context');
        }
        const { id } = req.params;
        const comment = await (0, comment_service_1.addComment)(id, req.body, req.user.id, req.user.role);
        return (0, response_1.getOkResponse)({ comment }, 0, 'Comment added successfully', 201);
    });
});
exports.default = commentRouter;
//# sourceMappingURL=comment.controller.js.map