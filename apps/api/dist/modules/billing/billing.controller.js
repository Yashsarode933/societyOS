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
exports.getRevenueStats = exports.getHistory = exports.verifyPayment = exports.createOrder = exports.generateMonthlyDues = void 0;
const client_1 = require("@prisma/client");
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const BillingService = __importStar(require("./billing.service"));
const generateMonthlyDues = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const result = await BillingService.generateMonthlyDues(req.tenantId, req.body.month, req.body.year, req.body.amount, req.user.id);
        res.status(201).json((0, apiResponse_1.successResponse)('Monthly dues generated', result));
    }
    catch (err) {
        next(err);
    }
};
exports.generateMonthlyDues = generateMonthlyDues;
const createOrder = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const order = await BillingService.createRazorpayOrder(req.body.paymentId, req.tenantId, req.user.id);
        res.json((0, apiResponse_1.successResponse)('Razorpay order created', order));
    }
    catch (err) {
        next(err);
    }
};
exports.createOrder = createOrder;
const verifyPayment = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const payment = await BillingService.verifyPayment(req.body.razorpayOrderId, req.body.razorpayPaymentId, req.body.signature, req.tenantId, req.user.id);
        res.json((0, apiResponse_1.successResponse)('Payment verified', payment));
    }
    catch (err) {
        next(err);
    }
};
exports.verifyPayment = verifyPayment;
const getHistory = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const history = await BillingService.getPaymentHistory(req.tenantId, req.user.id, req.user.role);
        res.json((0, apiResponse_1.successResponse)('Payment history fetched', history));
    }
    catch (err) {
        next(err);
    }
};
exports.getHistory = getHistory;
const getRevenueStats = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        if (req.user.role !== client_1.Role.MANAGER &&
            req.user.role !== client_1.Role.ADMIN &&
            req.user.role !== client_1.Role.SUPER_ADMIN) {
            throw new errorHandler_1.AppError('Insufficient permissions', 403);
        }
        const stats = await BillingService.getRevenueStats(req.tenantId);
        res.json((0, apiResponse_1.successResponse)('Revenue stats fetched', stats));
    }
    catch (err) {
        next(err);
    }
};
exports.getRevenueStats = getRevenueStats;
//# sourceMappingURL=billing.controller.js.map