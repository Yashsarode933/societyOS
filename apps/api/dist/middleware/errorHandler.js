"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.AppError = void 0;
const zod_1 = require("zod");
const logger_1 = __importDefault(require("../config/logger"));
const apiResponse_1 = require("../utils/apiResponse");
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
const errorHandler = (err, req, res, 
// eslint-disable-next-line @typescript-eslint/no-unused-vars
next) => {
    const asError = err;
    logger_1.default.error({
        message: asError?.message,
        stack: asError?.stack,
        url: req.url,
        method: req.method,
        tenantId: req.tenantId,
        userId: req.user?.id,
    });
    if (err instanceof zod_1.ZodError) {
        return res
            .status(400)
            .json((0, apiResponse_1.errorResponse)('Validation failed', err.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join(', ')));
    }
    if (err instanceof AppError) {
        return res.status(err.statusCode).json((0, apiResponse_1.errorResponse)(err.message));
    }
    return res.status(500).json((0, apiResponse_1.errorResponse)('Internal server error'));
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=errorHandler.js.map