"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiRateLimit = exports.authRateLimit = exports.globalRateLimit = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const apiResponse_1 = require("../utils/apiResponse");
const passthrough = (_req, _res, next) => next();
const isTestEnv = process.env.NODE_ENV === 'test';
exports.globalRateLimit = isTestEnv
    ? passthrough
    : (0, express_rate_limit_1.default)({
        windowMs: 15 * 60 * 1000,
        max: 100,
        message: (0, apiResponse_1.errorResponse)('Too many requests, please try again later'),
        standardHeaders: true,
        legacyHeaders: false,
    });
exports.authRateLimit = isTestEnv
    ? passthrough
    : (0, express_rate_limit_1.default)({
        windowMs: 15 * 60 * 1000,
        max: 10,
        message: (0, apiResponse_1.errorResponse)('Too many auth attempts, please try again in 15 minutes'),
        standardHeaders: true,
        legacyHeaders: false,
    });
exports.apiRateLimit = isTestEnv
    ? passthrough
    : (0, express_rate_limit_1.default)({
        windowMs: 60 * 1000,
        max: 60,
        message: (0, apiResponse_1.errorResponse)('Rate limit exceeded'),
        standardHeaders: true,
        legacyHeaders: false,
    });
//# sourceMappingURL=rateLimit.middleware.js.map