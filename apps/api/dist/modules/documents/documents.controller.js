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
exports.deleteDocument = exports.updateDocument = exports.getDocument = exports.listDocuments = exports.createDocument = void 0;
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const DocumentsService = __importStar(require("./documents.service"));
const createDocument = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const payload = req.body;
        const doc = await DocumentsService.createDocument({
            name: payload.name,
            description: payload.description,
            fileUrl: payload.fileUrl,
            fileType: payload.fileType,
            fileSize: payload.fileSize,
            tenantId: req.tenantId,
            uploadedById: req.user.id,
            category: payload.category,
            isPublic: payload.isPublic,
        });
        res.status(201).json((0, apiResponse_1.successResponse)('Document created', doc));
    }
    catch (err) {
        next(err);
    }
};
exports.createDocument = createDocument;
const listDocuments = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const page = req.query.page ? Number(req.query.page) : undefined;
        const limit = req.query.limit ? Number(req.query.limit) : undefined;
        const category = req.query.category;
        const result = await DocumentsService.getDocuments(req.tenantId, { category, page, limit }, {
            id: req.user?.id,
            role: req.user?.role,
        });
        res.json((0, apiResponse_1.successResponse)('Documents fetched', result.documents, {
            page: result.page,
            limit: limit || 20,
            total: result.total,
            totalPages: result.totalPages,
        }));
    }
    catch (err) {
        next(err);
    }
};
exports.listDocuments = listDocuments;
const getDocument = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const { id } = req.params;
        if (typeof id !== 'string')
            throw new errorHandler_1.AppError('Document id is required', 400);
        const doc = await DocumentsService.getDocumentById(id, req.tenantId);
        // if doc is not public, ensure requester has access
        if (!doc.isPublic) {
            if (!req.user)
                throw new errorHandler_1.AppError('Authentication required', 401);
            const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'];
            if (!allowedRoles.includes(req.user.role) && req.user.id !== doc.uploadedById) {
                throw new errorHandler_1.AppError('Insufficient permissions', 403);
            }
        }
        res.json((0, apiResponse_1.successResponse)('Document fetched', doc));
    }
    catch (err) {
        next(err);
    }
};
exports.getDocument = getDocument;
const updateDocument = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const { id } = req.params;
        if (typeof id !== 'string')
            throw new errorHandler_1.AppError('Document id is required', 400);
        const updated = await DocumentsService.updateDocument(id, req.tenantId, req.body, req.user.id);
        res.json((0, apiResponse_1.successResponse)('Document updated', updated));
    }
    catch (err) {
        next(err);
    }
};
exports.updateDocument = updateDocument;
const deleteDocument = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const { id } = req.params;
        if (typeof id !== 'string')
            throw new errorHandler_1.AppError('Document id is required', 400);
        await DocumentsService.deleteDocument(id, req.tenantId, req.user.id);
        res.json((0, apiResponse_1.successResponse)('Document deleted', null));
    }
    catch (err) {
        next(err);
    }
};
exports.deleteDocument = deleteDocument;
//# sourceMappingURL=documents.controller.js.map