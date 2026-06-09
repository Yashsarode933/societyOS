"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorResponse = exports.successResponse = void 0;
const successResponse = (message, data, meta) => ({
    success: true,
    message,
    data,
    meta,
});
exports.successResponse = successResponse;
const errorResponse = (message, error) => ({
    success: false,
    message,
    error,
});
exports.errorResponse = errorResponse;
//# sourceMappingURL=apiResponse.js.map