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
exports.updateStatus = exports.getComplaints = exports.createComplaint = void 0;
const client_1 = require("@prisma/client");
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const ComplaintsService = __importStar(require("./complaints.service"));
const createComplaint = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const complaint = await ComplaintsService.createComplaint({
            ...req.body,
            priority: req.body.priority,
            tenantId: req.tenantId,
            raisedById: req.user.id,
        });
        res.status(201).json((0, apiResponse_1.successResponse)('Complaint created', complaint));
    }
    catch (err) {
        next(err);
    }
};
exports.createComplaint = createComplaint;
const getComplaints = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const result = await ComplaintsService.getComplaints(req.tenantId, {
            status: req.query.status,
            category: req.query.category,
            page: req.query.page ? Number(req.query.page) : undefined,
            limit: req.query.limit ? Number(req.query.limit) : undefined,
        });
        res.json((0, apiResponse_1.successResponse)('Complaints fetched', result.complaints, {
            page: result.page,
            limit: req.query.limit ? Number(req.query.limit) : 20,
            total: result.total,
            totalPages: result.totalPages,
        }));
    }
    catch (err) {
        next(err);
    }
};
exports.getComplaints = getComplaints;
const updateStatus = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        if (req.user.role !== client_1.Role.MANAGER &&
            req.user.role !== client_1.Role.ADMIN &&
            req.user.role !== client_1.Role.SUPER_ADMIN) {
            throw new errorHandler_1.AppError('Insufficient permissions', 403);
        }
        const { complaintId } = req.params;
        if (typeof complaintId !== 'string') {
            throw new errorHandler_1.AppError('complaintId is required', 400);
        }
        const updated = await ComplaintsService.updateComplaintStatus(complaintId, req.tenantId, {
            status: req.body.status,
            assignedToId: req.body.assignedToId,
            comment: req.body.comment,
        }, req.user.id);
        res.json((0, apiResponse_1.successResponse)('Complaint updated', updated));
    }
    catch (err) {
        next(err);
    }
};
exports.updateStatus = updateStatus;
//# sourceMappingURL=complaints.controller.js.map