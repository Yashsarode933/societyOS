import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';

export const queryAuditLogs = async (
  tenantId: string | undefined,
  pagination: { page: number; limit: number },
  filters: { action?: string; entity?: string; userId?: string; from?: Date; to?: Date }
) => {
  const page = Math.max(1, pagination.page || 1);
  const limit = Math.min(200, pagination.limit || 50);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (tenantId) where.tenantId = tenantId;
  if (filters.action) where.action = filters.action;
  if (filters.entity) where.entity = filters.entity;
  if (filters.userId) where.userId = filters.userId;
  if (filters.from || filters.to) where.createdAt = {};
  if (filters.from) where.createdAt.gte = filters.from;
  if (filters.to) where.createdAt.lte = filters.to;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs, total, page, limit, totalPages: Math.ceil(total / limit) };
};
