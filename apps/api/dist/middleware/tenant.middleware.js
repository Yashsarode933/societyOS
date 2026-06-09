"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveTenant = void 0;
const db_1 = require("../config/db");
const redis_1 = __importDefault(require("../config/redis"));
const errorHandler_1 = require("./errorHandler");
const resolveTenant = async (req, res, next) => {
    try {
        if (req.user?.tenantId) {
            req.tenantId = req.user.tenantId;
            return next();
        }
        const tenantSlug = req.headers['x-tenant-slug'];
        if (!tenantSlug || typeof tenantSlug !== 'string') {
            return next();
        }
        const cacheKey = `tenant:slug:${tenantSlug}`;
        const cachedTenantId = await redis_1.default.get(cacheKey);
        if (cachedTenantId) {
            req.tenantId = cachedTenantId;
            return next();
        }
        const tenant = await db_1.prisma.tenant.findUnique({
            where: { slug: tenantSlug },
            select: { id: true, status: true },
        });
        if (!tenant)
            throw new errorHandler_1.AppError('Tenant not found', 404);
        if (tenant.status === 'SUSPENDED')
            throw new errorHandler_1.AppError('Account suspended', 403);
        await redis_1.default.setex(cacheKey, 300, tenant.id);
        req.tenantId = tenant.id;
        next();
    }
    catch (err) {
        next(err);
    }
};
exports.resolveTenant = resolveTenant;
//# sourceMappingURL=tenant.middleware.js.map