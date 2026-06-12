"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSocietyStats = exports.getTenantMembers = exports.updateSociety = exports.getAllSocieties = exports.getSocietyBySlug = exports.createSociety = void 0;
const db_1 = require("../../config/db");
const redis_1 = __importDefault(require("../../config/redis"));
const errorHandler_1 = require("../../middleware/errorHandler");
const createSociety = async (data) => {
    const existing = await db_1.prisma.tenant.findUnique({ where: { slug: data.slug } });
    if (existing)
        throw new errorHandler_1.AppError('Society slug already taken', 409);
    return db_1.prisma.tenant.create({ data });
};
exports.createSociety = createSociety;
const getSocietyBySlug = async (slug) => {
    const tenant = await db_1.prisma.tenant.findUnique({
        where: { slug },
        select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            city: true,
            state: true,
            phone: true,
            email: true,
            logoUrl: true,
            plan: true,
            status: true,
            _count: { select: { users: true, complaints: true } },
        },
    });
    if (!tenant)
        throw new errorHandler_1.AppError('Society not found', 404);
    return tenant;
};
exports.getSocietyBySlug = getSocietyBySlug;
const getAllSocieties = async (page = 1, limit = 20) => {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;
    const [tenants, total] = await Promise.all([
        db_1.prisma.tenant.findMany({
            skip,
            take: safeLimit,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                name: true,
                slug: true,
                city: true,
                status: true,
                plan: true,
                createdAt: true,
                _count: { select: { users: true } },
            },
        }),
        db_1.prisma.tenant.count(),
    ]);
    return { tenants, total, page: safePage, totalPages: Math.ceil(total / safeLimit) };
};
exports.getAllSocieties = getAllSocieties;
const updateSociety = async (tenantId, data) => {
    await redis_1.default.del(`tenant:${tenantId}`);
    return db_1.prisma.tenant.update({ where: { id: tenantId }, data });
};
exports.updateSociety = updateSociety;
const getTenantMembers = async (tenantId) => {
    return db_1.prisma.user.findMany({
        where: { tenantId, isActive: true },
        orderBy: [{ role: 'asc' }, { firstName: 'asc' }],
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            phone: true,
            flatNumber: true,
            block: true,
            floor: true,
            isEmailVerified: true,
            lastLoginAt: true,
            createdAt: true,
        },
    });
};
exports.getTenantMembers = getTenantMembers;
const getSocietyStats = async (tenantId) => {
    const [totalMembers, openComplaints, pendingPayments, upcomingBookings] = await Promise.all([
        db_1.prisma.user.count({ where: { tenantId, isActive: true } }),
        db_1.prisma.complaint.count({
            where: { tenantId, status: { in: ['OPEN', 'IN_PROGRESS'] } },
        }),
        db_1.prisma.payment.count({ where: { tenantId, status: 'PENDING' } }),
        db_1.prisma.booking.count({
            where: { tenantId, status: 'CONFIRMED', date: { gte: new Date() } },
        }),
    ]);
    return { totalMembers, openComplaints, pendingPayments, upcomingBookings };
};
exports.getSocietyStats = getSocietyStats;
//# sourceMappingURL=societies.service.js.map