"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSuperAnalytics = exports.getTenantAnalytics = void 0;
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AnalyticsService = __importStar(require("./analytics.service"));
const getTenantAnalytics = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const analytics = await AnalyticsService.getTenantAnalytics(req.tenantId);
        res.json((0, apiResponse_1.successResponse)('Tenant analytics fetched', analytics));
    }
    catch (err) {
        next(err);
    }
};
exports.getTenantAnalytics = getTenantAnalytics;
const getSuperAnalytics = async (_req, res, next) => {
    try {
        const analytics = await AnalyticsService.getSuperAdminAnalytics();
        res.json((0, apiResponse_1.successResponse)('Platform analytics fetched', analytics));
    }
    catch (err) {
        next(err);
    }
};
exports.getSuperAnalytics = getSuperAnalytics;
//# sourceMappingURL=analytics.controller.js.map