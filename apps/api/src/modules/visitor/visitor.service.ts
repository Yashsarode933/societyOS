import { VisitorStatus, VisitorPurpose, Role } from '@prisma/client';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { createNotification } from '../notifications/notification.service';
import { triggerWebhooks } from '../webhooks/webhook.service';

export const createVisitor = async (
  tenantId: string,
  data: {
    name: string;
    phone?: string;
    email?: string;
    purpose?: VisitorPurpose;
    vehicleNo?: string;
    photoUrl?: string;
    hostId?: string;
  },
  userId: string
) => {
  // If no host specified, use the current user
  const targetHostId = data.hostId || userId;

  // Verify host belongs to tenant (skip if using current user)
  if (data.hostId) {
    const host = await prisma.user.findFirst({
      where: { id: data.hostId, tenantId },
    });
    if (!host) throw new AppError('Host not found', 404);
  }

  const visitor = await prisma.visitor.create({
    data: {
      name: data.name,
      phone: data.phone,
      email: data.email,
      purpose: (data.purpose || 'GUEST') as any,
      vehicleNo: data.vehicleNo,
      photoUrl: data.photoUrl,
      hostId: targetHostId,
      tenantId,
    },
    include: {
      host: { select: { firstName: true, lastName: true, flatNumber: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'Visitor',
    entityId: visitor.id,
    newValue: { name: visitor.name, status: visitor.status },
  });

  // Notify host resident (only if host exists)
  if (data.hostId) {
    await createNotification({
      userId: data.hostId,
      tenantId,
      type: 'VISITOR_CHECKED_IN',
      title: 'New visitor expected',
      message: `${visitor.name} is expected to visit`,
      metadata: { visitorId: visitor.id },
    });
  }

  return visitor;
};

export const getVisitors = async (
  tenantId: string,
  filters: {
    status?: VisitorStatus;
    page?: number;
    limit?: number;
    hostId?: string;
    date?: string;
  }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: any = { tenantId };

  if (filters.status) where.status = filters.status;
  if (filters.hostId) where.hostId = filters.hostId;
  if (filters.date) {
    const date = new Date(filters.date);
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    where.createdAt = { gte: date, lt: nextDay };
  }

  const [visitors, total] = await Promise.all([
    prisma.visitor.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        host: { select: { firstName: true, lastName: true, flatNumber: true } },
      },
    }),
    prisma.visitor.count({ where }),
  ]);

  return { visitors, total, page, totalPages: Math.ceil(total / limit) };
};

export const updateVisitor = async (
  id: string,
  tenantId: string,
  data: {
    status?: VisitorStatus;
    checkOutAt?: Date;
  },
  userId: string
) => {
  const existing = await prisma.visitor.findFirst({
    where: { id, tenantId },
  });
  if (!existing) throw new AppError('Visitor not found', 404);

  const updateData: any = {};
  if (data.status) updateData.status = data.status;
  if (data.checkOutAt) updateData.checkOutAt = data.checkOutAt;
  if (data.status === 'CHECKED_IN' && !existing.checkInAt) {
    updateData.checkInAt = new Date();
  }

  const updated = await prisma.visitor.update({
    where: { id },
    data: updateData,
    include: {
      host: { select: { firstName: true, lastName: true, flatNumber: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'UPDATE',
    entity: 'Visitor',
    entityId: id,
    oldValue: { status: existing.status },
    newValue: { status: data.status },
  });

  // Send webhook for visitor checked in
  if (data.status === 'CHECKED_IN') {
    await triggerWebhooks(tenantId, 'VISITOR_CHECKED_IN', { visitor: updated });
  }

  // Notify host on status change
  await createNotification({
    userId: existing.hostId,
    tenantId,
    type: 'VISITOR_CHECKED_IN',
    title: 'Visitor status updated',
    message: `${updated.name}'s visit has been updated to ${data.status}`,
    metadata: { visitorId: id },
  });

  return updated;
};

export const deleteVisitor = async (id: string, tenantId: string, userId: string) => {
  const visitor = await prisma.visitor.findFirst({
    where: { id, tenantId },
  });
  if (!visitor) throw new AppError('Visitor not found', 404);

  await prisma.visitor.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId,
    action: 'DELETE',
    entity: 'Visitor',
    entityId: id,
    oldValue: { name: visitor.name },
  });

  return visitor;
};

export const getRecentVisitorsForNotification = async (tenantId: string) => {
  const oneDayAgo = new Date();
  oneDayAgo.setDate(oneDayAgo.getDate() - 1);

  return await prisma.visitor.findMany({
    where: {
      tenantId,
      createdAt: { gte: oneDayAgo },
      status: 'CHECKED_IN',
    },
    include: {
      host: { select: { firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
};