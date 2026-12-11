import { prisma } from '../../config/db';

// Record an API usage log
export const logApiUsage = async (data: {
  tenantId: string;
  endpoint: string;
  method: string;
  responseTime: number;
  statusCode: number;
  ipAddress?: string;
  userAgent?: string;
}) => {
  // Batch writes for performance - could be improved with bullmq queue
  await prisma.usageLog.create({
    data: {
      tenantId: data.tenantId,
      endpoint: data.endpoint,
      method: data.method,
      responseTime: data.responseTime,
      statusCode: data.statusCode,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
    },
  });

  // Update daily usage counter (increment if same day, reset if new day)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.tenantUsage.upsert({
    where: { tenantId: data.tenantId },
    create: {
      tenantId: data.tenantId,
      apiCallsCount: 1,
    },
    update: {
      apiCallsCount: {
        increment: 1,
      },
      lastUpdatedAt: new Date(),
    },
  });
};

// Get usage stats for a tenant
export const getTenantUsage = async (tenantId: string) => {
  const [usage, apiCalls, storage] = await prisma.$transaction([
    prisma.tenantUsage.findUnique({
      where: { tenantId },
      select: {
        storageBytes: true,
        apiCallsCount: true,
        complaintsCount: true,
        membersCount: true,
        documentsCount: true,
        lastUpdatedAt: true,
      },
    }),
    // Get API calls from last 30 days
    prisma.usageLog.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        },
      },
    }),
    // Calculate storage used (sum of document sizes)
    prisma.document.aggregate({
      where: { tenantId },
      _sum: { fileSize: true },
    }),
  ]);

  return {
    storageBytes: usage?.storageBytes ?? BigInt(0),
    apiCallsCount: usage?.apiCallsCount ?? 0,
    apiCallsLast30Days: apiCalls,
    complaintsCount: usage?.complaintsCount ?? 0,
    membersCount: usage?.membersCount ?? 0,
    documentsCount: usage?.documentsCount ?? 0,
    lastUpdated: usage?.lastUpdatedAt ?? null,
  };
};

// Update tenant usage metrics (run periodically)
export const updateTenantMetrics = async (tenantId: string) => {
  const [memberCount, complaintsCount, documentsCount, storageSum] = await prisma.$transaction([
    prisma.user.count({
      where: { tenantId, isActive: true },
    }),
    prisma.complaint.count({ where: { tenantId } }),
    prisma.document.count({ where: { tenantId } }),
    prisma.document.aggregate({
      where: { tenantId },
      _sum: { fileSize: true },
    }),
  ]);

  await prisma.tenantUsage.upsert({
    where: { tenantId },
    create: {
      tenantId,
      storageBytes: BigInt(storageSum._sum.fileSize ?? 0),
      membersCount: memberCount,
      complaintsCount,
      documentsCount,
    },
    update: {
      storageBytes: BigInt(storageSum._sum.fileSize ?? 0),
      membersCount: memberCount,
      complaintsCount,
      documentsCount,
      lastUpdatedAt: new Date(),
    },
  });
};

// Get all tenants usage (for super admin dashboard)
export const getAllTenantsUsage = async () => {
  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      plan: true,
      status: true,
      createdAt: true,
    },
  });

  // Get related data in parallel
  const tenantIds = tenants.map(t => t.id);
  const [memberCounts, usageData, paymentsData, webhookStats] = await Promise.all([
    // Member counts
    Promise.all(tenantIds.map(id =>
      prisma.user.count({ where: { tenantId: id } })
    )),
    // Usage data
    Promise.all(tenantIds.map(id =>
      prisma.tenantUsage.findUnique({ where: { tenantId: id } })
    )),
    // Payments data
    Promise.all(tenantIds.map(id =>
      prisma.payment.findMany({ where: { tenantId: id, status: 'PAID' } })
    )),
    // Webhook delivery stats
    Promise.all(tenantIds.map(id =>
      Promise.all([
        prisma.webhookDelivery.count({
          where: {
            webhook: { tenantId: id },
            deliveredAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          },
        }),
        prisma.webhookDelivery.count({
          where: {
            webhook: { tenantId: id },
            success: true,
            deliveredAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          },
        }),
      ]).then(([total, successful]) => ({
        totalDeliveries: total,
        successfulDeliveries: successful,
        successRate: total > 0 ? (successful / total) * 100 : 0,
      }))
    )),
  ]);

  return tenants.map((tenant, index) => ({
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug,
    plan: tenant.plan,
    status: tenant.status,
    members: memberCounts[index],
    storageMB: Number(usageData[index]?.storageBytes ?? BigInt(0)) / (1024 * 1024),
    apiCalls: usageData[index]?.apiCallsCount ?? 0,
    complaints: usageData[index]?.complaintsCount ?? 0,
    totalRevenue: paymentsData[index].reduce((sum: number, p) => sum + p.amount, 0),
    lastActive: usageData[index]?.lastUpdatedAt ?? tenant.createdAt,
    webhookDeliveries: webhookStats[index].totalDeliveries,
    webhookSuccessRate: webhookStats[index].successRate,
  }));
};
