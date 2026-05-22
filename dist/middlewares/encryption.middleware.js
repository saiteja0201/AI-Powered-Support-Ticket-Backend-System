"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decryptionMiddleware = exports.encryptionMiddleware = void 0;
const encryptionMiddleware = (req, res, next) => {
    const apiResponse = res.locals.apiResponse;
    if (!apiResponse) {
        next();
        return;
    }
    // In the future, encryption of the response body will happen here.
    // Currently, it writes the status and sends the response payload back to the client.
    res.status(apiResponse.statusCode).json(apiResponse.body);
};
exports.encryptionMiddleware = encryptionMiddleware;
const decryptionMiddleware = (req, res, next) => {
    // In the future, decryption of the request body/query/params will happen here.
    next();
};
exports.decryptionMiddleware = decryptionMiddleware;
//# sourceMappingURL=encryption.middleware.js.map