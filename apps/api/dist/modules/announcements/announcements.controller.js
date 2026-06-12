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
exports.deleteAnnouncement = exports.updateAnnouncement = exports.getAnnouncement = exports.listAnnouncements = exports.createAnnouncement = void 0;
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AnnouncementsService = __importStar(require("./announcements.service"));
const createAnnouncement = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const payload = req.body;
        const ann = await AnnouncementsService.createAnnouncement({
            title: payload.title,
            content: payload.content,
            tenantId: req.tenantId,
            authorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || req.user.email,
            isPinned: payload.isPinned,
            expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
            createdById: req.user.id,
        });
        res.status(201).json((0, apiResponse_1.successResponse)('Announcement created', ann));
    }
    catch (err) {
        next(err);
    }
};
exports.createAnnouncement = createAnnouncement;
const listAnnouncements = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const page = req.query.page ? Number(req.query.page) : undefined;
        const limit = req.query.limit ? Number(req.query.limit) : undefined;
        const onlyActive = req.query.onlyActive === '1' || req.query.onlyActive === 'true';
        const result = await AnnouncementsService.listAnnouncements(req.tenantId, { page, limit, onlyActive });
        res.json((0, apiResponse_1.successResponse)('Announcements fetched', result.announcements, {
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
exports.listAnnouncements = listAnnouncements;
const getAnnouncement = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const { id } = req.params;
        if (typeof id !== 'string')
            throw new errorHandler_1.AppError('Announcement id is required', 400);
        const ann = await AnnouncementsService.getAnnouncementById(id, req.tenantId);
        res.json((0, apiResponse_1.successResponse)('Announcement fetched', ann));
    }
    catch (err) {
        next(err);
    }
};
exports.getAnnouncement = getAnnouncement;
const updateAnnouncement = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const { id } = req.params;
        if (typeof id !== 'string')
            throw new errorHandler_1.AppError('Announcement id is required', 400);
        const updated = await AnnouncementsService.updateAnnouncement(id, req.tenantId, {
            title: req.body.title,
            content: req.body.content,
            isPinned: req.body.isPinned,
            expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
        }, req.user.id);
        res.json((0, apiResponse_1.successResponse)('Announcement updated', updated));
    }
    catch (err) {
        next(err);
    }
};
exports.updateAnnouncement = updateAnnouncement;
const deleteAnnouncement = async (req, res, next) => {
    try {
        if (!req.user || !req.tenantId)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const { id } = req.params;
        if (typeof id !== 'string')
            throw new errorHandler_1.AppError('Announcement id is required', 400);
        await AnnouncementsService.deleteAnnouncement(id, req.tenantId, req.user.id);
        res.json((0, apiResponse_1.successResponse)('Announcement deleted', null));
    }
    catch (err) {
        next(err);
    }
};
exports.deleteAnnouncement = deleteAnnouncement;
//# sourceMappingURL=announcements.controller.js.map