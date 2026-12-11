import { prisma } from '../../config/db';
import redis from '../../config/redis';

// Plan pricing in INR for MRR calculation
const PLAN_PRICES_INR: Record<string, number> = {
  FREE: 0,
  BASIC: 1999,
  PRO: 4999,
  ENTERPRISE: 9999,
};

export const getTenantAnalytics = async (tenantId: string) => {
  const cacheKey = `analytics:${tenantId}`;
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  const now = new Date();
  const last12Months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return { month: d.getMonth() + 1, year: d.getFullYear() };
  }).reverse();

  const [
    totalMembers,
    activeComplaints,
    resolvedThisMonth,
    revenueByMonth,
    complaintsByCategory,
    paymentStats,
  ] = await Promise.all([
    prisma.user.count({ where: { tenantId, isActive: true, role: 'RESIDENT' } }),
    prisma.complaint.count({ where: { tenantId, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.complaint.count({
      where: {
        tenantId,
        status: 'RESOLVED',
        resolvedAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) },
      },
    }),
    Promise.all(
      last12Months.map(async ({ month, year }) => {
        const result = await prisma.payment.aggregate({
          where: { tenantId, month, year, status: 'PAID' },
          _sum: { amount: true },
          _count: true,
        });
        return { month, year, revenue: result._sum.amount || 0, count: result._count };
      })
    ),
    prisma.complaint.groupBy({
      by: ['category'],
      where: { tenantId },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 8,
    }),
    prisma.payment.groupBy({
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

  await redis.setex(cacheKey, 300, JSON.stringify(analytics));
  return analytics;
};

export const getSuperAdminAnalytics = async () => {
  const cacheKey = 'analytics:super';
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  const now = new Date();
  const last12Months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return { month: d.getMonth() + 1, year: d.getFullYear() };
  }).reverse();

  const [
    totalTenants,
    activeTenants,
    totalUsers,
    totalRevenue,
    recentTenants,
    subscriptions,
    revenueByMonth,
    tenantsByMonth,
    complaintsByMonth,
  ] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { status: 'ACTIVE' } }),
    prisma.user.count({ where: { role: { not: 'SUPER_ADMIN' } } }),
    prisma.payment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
    prisma.tenant.findMany({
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
    prisma.subscription.findMany({
      where: { status: { in: ['ACTIVE', 'TRIALING'] } },
      select: { plan: true, tenantId: true },
    }),
    Promise.all(
      last12Months.map(async ({ month, year }) => {
        const result = await prisma.payment.aggregate({
          where: { month, year, status: 'PAID' },
          _sum: { amount: true },
          _count: true,
        });
        return { month, year, revenue: result._sum.amount || 0, count: result._count };
      })
    ),
    Promise.all(
      last12Months.map(async ({ month, year }) => {
        const count = await prisma.tenant.count({
          where: {
            createdAt: {
              gte: new Date(year, month - 1, 1),
              lt: new Date(year, month, 1),
            },
          },
        });
        return { month, year, count };
      })
    ),
    Promise.all(
      last12Months.map(async ({ month, year }) => {
        const counts = await prisma.complaint.groupBy({
          by: ['status'],
          where: {
            createdAt: {
              gte: new Date(year, month - 1, 1),
              lt: new Date(year, month, 1),
            },
          },
          _count: { id: true },
        });
        return {
          month,
          year,
          open: counts.find((c) => c.status === 'OPEN')?._count.id || 0,
          inProgress: counts.find((c) => c.status === 'IN_PROGRESS')?._count.id || 0,
          resolved: counts.find((c) => c.status === 'RESOLVED')?._count.id || 0,
          closed: counts.find((c) => c.status === 'CLOSED')?._count.id || 0,
        };
      })
    ),
  ]);

  const mrr = subscriptions.reduce((sum, sub) => {
    return sum + (PLAN_PRICES_INR[sub.plan] || 0);
  }, 0);

  const churnedTenants = await prisma.tenant.count({
    where: {
      status: 'CANCELLED',
      updatedAt: {
        gte: new Date(now.getFullYear(), now.getMonth(), 1),
      },
    },
  });

  const churnRate = activeTenants > 0 ? (churnedTenants / activeTenants) * 100 : 0;

  const result = {
    totalTenants,
    activeTenants,
    totalUsers,
    totalRevenue: totalRevenue._sum.amount || 0,
    mrr,
    churnRate,
    arpu: activeTenants > 0 ? (mrr * 12) / activeTenants : 0, // Annual revenue per active tenant
    ltv: activeTenants > 0 ? mrr * 12 * 2 : 0, // Estimated 2-year customer lifetime value
    recentTenants,
    revenueByMonth,
    tenantsByMonth,
    complaintsByMonth,
    planDistribution: Object.entries(
      subscriptions.reduce((acc: Record<string, number>, sub) => {
        acc[sub.plan] = (acc[sub.plan] || 0) + 1;
        return acc;
      }, {})
    ).map(([plan, count]) => ({ plan, count })),
  };

  await redis.setex(cacheKey, 120, JSON.stringify(result));
  return result;
};
