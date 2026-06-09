"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSuperAdminAnalytics = exports.getTenantAnalytics = void 0;
const db_1 = require("../../config/db");
const redis_1 = __importDefault(require("../../config/redis"));
const getTenantAnalytics = async (tenantId) => {
    const cacheKey = `analytics:${tenantId}`;
    const cached = await redis_1.default.get(cacheKey);
    if (cached)
        return JSON.parse(cached);
    const now = new Date();
    const last12Months = Array.from({ length: 12 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        return { month: d.getMonth() + 1, year: d.getFullYear() };
    }).reverse();
    const [totalMembers, activeComplaints, resolvedThisMonth, revenueByMonth, complaintsByCategory, paymentStats,] = await Promise.all([
        db_1.prisma.user.count({ where: { tenantId, isActive: true, role: 'RESIDENT' } }),
        db_1.prisma.complaint.count({ where: { tenantId, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
        db_1.prisma.complaint.count({
            where: {
                tenantId,
                status: 'RESOLVED',
                resolvedAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) },
            },
        }),
        Promise.all(last12Months.map(async ({ month, year }) => {
            const result = await db_1.prisma.payment.aggregate({
                where: { tenantId, month, year, status: 'PAID' },
                _sum: { amount: true },
                _count: true,
            });
            return { month, year, revenue: result._sum.amount || 0, count: result._count };
        })),
        db_1.prisma.complaint.groupBy({
            by: ['category'],
            where: { tenantId },
            _count: { id: true },
            orderBy: { _count: { id: 'desc' } },
            take: 8,
        }),
        db_1.prisma.payment.groupBy({
            by: ['status'],
            where: { tenantId },
            _sum: { amount: true },
            _count: true,
        }),
    ]);
    const analytics = {
        totalMembers,
        activeComplaints,
        resolvedThisMonth,
        revenueByMonth,
        complaintsByCategory: complaintsByCategory.map((c) => ({
            category: c.category,
            count: c._count.id,
        })),
        paymentStats,
    };
    await redis_1.default.setex(cacheKey, 300, JSON.stringify(analytics));
    return analytics;
};
exports.getTenantAnalytics = getTenantAnalytics;
const getSuperAdminAnalytics = async () => {
    const cacheKey = 'analytics:super';
    const cached = await redis_1.default.get(cacheKey);
    if (cached)
        return JSON.parse(cached);
    const [totalTenants, activeTenants, totalUsers, totalRevenue, recentTenants] = await Promise.all([
        db_1.prisma.tenant.count(),
        db_1.prisma.tenant.count({ where: { status: 'ACTIVE' } }),
        db_1.prisma.user.count({ where: { role: { not: 'SUPER_ADMIN' } } }),
        db_1.prisma.payment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
        db_1.prisma.tenant.findMany({
            orderBy: { createdAt: 'desc' },
            take: 10,
            select: {
                id: true,
                name: true,
                slug: true,
                plan: true,
                status: true,
                createdAt: true,
                _count: { select: { users: true } },
            },
        }),
    ]);
    const result = {
        totalTenants,
        activeTenants,
        totalUsers,
        totalRevenue: totalRevenue._sum.amount || 0,
        recentTenants,
    };
    await redis_1.default.setex(cacheKey, 120, JSON.stringify(result));
    return result;
};
exports.getSuperAdminAnalytics = getSuperAdminAnalytics;
//# sourceMappingURL=analytics.service.js.map