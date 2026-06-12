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
exports.getStats = exports.getMembers = exports.updateSociety = exports.getBySlug = exports.getAllSocieties = exports.createSociety = void 0;
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const SocietiesService = __importStar(require("./societies.service"));
const createSociety = async (req, res, next) => {
    try {
        const tenant = await SocietiesService.createSociety(req.body);
        res.status(201).json((0, apiResponse_1.successResponse)('Society created', tenant));
    }
    catch (err) {
        next(err);
    }
};
exports.createSociety = createSociety;
const getAllSocieties = async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 20);
        const result = await SocietiesService.getAllSocieties(page, limit);
        res.json((0, apiResponse_1.successResponse)('Societies fetched', result.tenants, {
            page: result.page,
            limit,
            total: result.total,
            totalPages: result.totalPages,
        }));
    }
    catch (err) {
        next(err);
    }
};
exports.getAllSocieties = getAllSocieties;
const getBySlug = async (req, res, next) => {
    try {
        const { slug } = req.params;
        if (typeof slug !== 'string')
            throw new errorHandler_1.AppError('Slug is required', 400);
        const tenant = await SocietiesService.getSocietyBySlug(slug);
        res.json((0, apiResponse_1.successResponse)('Society fetched', tenant));
    }
    catch (err) {
        next(err);
    }
};
exports.getBySlug = getBySlug;
const updateSociety = async (req, res, next) => {
    try {
        const { tenantId } = req.params;
        if (typeof tenantId !== 'string')
            throw new errorHandler_1.AppError('tenantId is required', 400);
        const tenant = await SocietiesService.updateSociety(tenantId, req.body);
        res.json((0, apiResponse_1.successResponse)('Society updated', tenant));
    }
    catch (err) {
        next(err);
    }
};
exports.updateSociety = updateSociety;
const getMembers = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const members = await SocietiesService.getTenantMembers(req.tenantId);
        res.json((0, apiResponse_1.successResponse)('Members fetched', members));
    }
    catch (err) {
        next(err);
    }
};
exports.getMembers = getMembers;
const getStats = async (req, res, next) => {
    try {
        if (!req.tenantId) {
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        }
        const stats = await SocietiesService.getSocietyStats(req.tenantId);
        res.json((0, apiResponse_1.successResponse)('Society stats fetched', stats));
    }
    catch (err) {
        next(err);
    }
};
exports.getStats = getStats;
//# sourceMappingURL=societies.controller.js.map