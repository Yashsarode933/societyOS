import { prisma } from '../../config/db';
import redis from '../../config/redis';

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

  const [totalTenants, activeTenants, totalUsers, totalRevenue, recentTenants] =
    await Promise.all([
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
    ]);

  const result = {
    totalTenants,
    activeTenants,
    totalUsers,
    totalRevenue: totalRevenue._sum.amount || 0,
    recentTenants,
  };

  await redis.setex(cacheKey, 120, JSON.stringify(result));
  return result;
};

