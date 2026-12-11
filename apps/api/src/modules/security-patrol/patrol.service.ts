import { SecurityPatrolStatus } from '@prisma/client';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';

export const createPatrol = async (
  tenantId: string,
  data: {
    guardId: string;
    date: string;
    shift?: string;
    route?: string;
    notes?: string;
  },
  userId: string
) => {
  const guard = await prisma.user.findFirst({
    where: { id: data.guardId, tenantId },
  });
  if (!guard) throw new AppError('Guard not found', 404);

  const patrol = await prisma.securityPatrol.create({
    data: {
      ...data,
      tenantId,
      date: new Date(data.date),
      shift: data.shift as any || 'DAY',
    },
    include: {
      guard: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'SecurityPatrol',
    entityId: patrol.id,
    newValue: { guardId: patrol.guardId, date: patrol.date, shift: patrol.shift },
  });

  return patrol;
};

export const getPatrols = async (
  tenantId: string,
  filters: {
    status?: SecurityPatrolStatus;
    guardId?: string;
    date?: string;
    page?: number;
    limit?: number;
  }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: any = { tenantId };
  if (filters.status) where.status = filters.status;
  if (filters.guardId) where.guardId = filters.guardId;
  if (filters.date) where.date = { gte: new Date(filters.date), lt: new Date(new Date(filters.date).getTime() + 24 * 60 * 60 * 1000) };

  const [patrols, total] = await Promise.all([
    prisma.securityPatrol.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        guard: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.securityPatrol.count({ where }),
  ]);

  return { patrols, total, page, totalPages: Math.ceil(total / limit) };
};

export const getPatrolById = async (id: string, tenantId: string) => {
  const patrol = await prisma.securityPatrol.findFirst({
    where: { id, tenantId },
    include: {
      guard: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  if (!patrol) throw new AppError('Patrol not found', 404);
  return patrol;
};

export const updatePatrol = async (
  id: string,
  tenantId: string,
  data: {
    status?: SecurityPatrolStatus;
    checkInAt?: string;
    checkOutAt?: string;
    notes?: string;
    route?: string;
  },
  userId: string
) => {
  const existing = await prisma.securityPatrol.findFirst({
    where: { id, tenantId },
  });

  if (!existing) throw new AppError('Patrol not found', 404);

  const updateData: any = { ...data };
  if (data.checkInAt) updateData.checkInAt = new Date(data.checkInAt);
  if (data.checkOutAt) updateData.checkOutAt = new Date(data.checkOutAt);

  const updated = await prisma.securityPatrol.update({
    where: { id },
    data: updateData,
    include: {
      guard: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'UPDATE',
    entity: 'SecurityPatrol',
    entityId: id,
    oldValue: { status: existing.status },
    newValue: data,
  });

  return updated;
};

export const deletePatrol = async (id: string, tenantId: string, userId: string) => {
  const patrol = await prisma.securityPatrol.findFirst({
    where: { id, tenantId },
  });

  if (!patrol) throw new AppError('Patrol not found', 404);

  await prisma.securityPatrol.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId,
    action: 'DELETE',
    entity: 'SecurityPatrol',
    entityId: id,
    oldValue: { guardId: patrol.guardId, date: patrol.date },
  });

  return patrol;
};

export const getPatrolStats = async (tenantId: string) => {
  const [total, byStatus, todayCount] = await Promise.all([
    prisma.securityPatrol.count({ where: { tenantId } }),
    prisma.securityPatrol.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: { status: true },
    }),
    prisma.securityPatrol.count({
      where: {
        tenantId,
        date: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
          lt: new Date(new Date().setHours(0, 0, 0, 0) + 24 * 60 * 60 * 1000),
        },
      },
    }),
  ]);

  const statusCounts = byStatus.reduce((acc: any, curr: any) => {
    acc[curr.status] = curr._count.status;
    return acc;
  }, { SCHEDULED: 0, IN_PROGRESS: 0, COMPLETED: 0, MISSED: 0 });

  return {
    total,
    totalToday: todayCount,
    statusCounts,
  };
};