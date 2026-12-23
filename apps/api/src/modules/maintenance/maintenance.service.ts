import { MaintenanceStatus, Role } from '@prisma/client';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { createNotification } from '../notifications/notification.service';

export const createMaintenance = async (
  tenantId: string,
  data: {
    title: string;
    description: string;
    category?: string;
    priority?: string;
    imageUrls?: string[];
  },
  userId: string
) => {
  const maintenance = await prisma.maintenance.create({
    data: {
      title: data.title,
      description: data.description,
      category: (data.category || 'OTHER') as any,
      priority: (data.priority || 'MEDIUM') as any,
      imageUrls: data.imageUrls || [],
      tenantId,
      raisedById: userId,
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'Maintenance',
    entityId: maintenance.id,
    newValue: { title: maintenance.title, status: maintenance.status },
  });

  // Notify managers
  const managers = await prisma.user.findMany({
    where: { tenantId, role: { in: [Role.MANAGER, Role.ADMIN] } },
    select: { id: true },
  });
  await Promise.all(
    managers.map((m) =>
      createNotification({
        userId: m.id,
        tenantId,
        type: 'SYSTEM',
        title: 'New maintenance request',
        message: `New maintenance request: ${maintenance.title}`,
        metadata: { maintenanceId: maintenance.id },
      })
    )
  );

  return maintenance;
};

export const getMaintenances = async (
  tenantId: string,
  filters: {
    status?: MaintenanceStatus;
    page?: number;
    limit?: number;
    userId?: string;
    assignedToId?: string;
  }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: {
    tenantId: string;
    status?: MaintenanceStatus;
    raisedById?: string;
    assignedToId?: string | null;
  } = { tenantId };

  if (filters.status) where.status = filters.status;
  if (filters.userId) where.raisedById = filters.userId;
  if (filters.assignedToId !== undefined) where.assignedToId = filters.assignedToId;

  const [maintenances, total] = await Promise.all([
    prisma.maintenance.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        raisedBy: { select: { id: true, firstName: true, lastName: true, flatNumber: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.maintenance.count({ where }),
  ]);

  return { maintenances, total, page, totalPages: Math.ceil(total / limit) };
};

export const updateMaintenance = async (
  id: string,
  tenantId: string,
  data: {
    status?: MaintenanceStatus;
    assignedToId?: string;
    rejectReason?: string;
  },
  userId: string
) => {
  const existing = await prisma.maintenance.findFirst({
    where: { id, tenantId },
  });
  if (!existing) throw new AppError('Maintenance request not found', 404);

  const { status, assignedToId, rejectReason } = data;
  const updateData: any = { rejectReason };
  if (status) updateData.status = status;
  if (assignedToId !== undefined) updateData.assignedToId = assignedToId;
  if (status === 'RESOLVED') updateData.resolvedAt = new Date();

  const updated = await prisma.maintenance.update({
    where: { id },
    data: updateData,
    include: {
      raisedBy: { select: { firstName: true, lastName: true } },
      assignedTo: { select: { firstName: true, lastName: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'UPDATE',
    entity: 'Maintenance',
    entityId: id,
    oldValue: { status: existing.status },
    newValue: { status: data.status },
  });

  // Notify requester on status change
  await createNotification({
    userId: existing.raisedById,
    tenantId,
    type: 'SYSTEM',
    title: 'Maintenance request updated',
    message: `Your request "${existing.title}" has been updated${data.status ? ` to ${data.status}` : ''}`,
    metadata: { maintenanceId: id },
  });

  return updated;
};

export const addComment = async (
  maintenanceId: string,
  tenantId: string,
  content: string,
  userId: string
) => {
  const maintenance = await prisma.maintenance.findFirst({
    where: { id: maintenanceId, tenantId },
    select: { raisedById: true },
  });
  if (!maintenance) throw new AppError('Maintenance request not found', 404);

  const comment = await prisma.maintenanceComment.create({
    data: {
      maintenanceId,
      content,
      authorName: 'User',
    },
  });

  // Notify assignee and requester
  await createNotification({
    userId: maintenance.raisedById,
    tenantId,
    type: 'SYSTEM',
    title: 'New comment on maintenance request',
    message: `A new comment was added to your maintenance request`,
    metadata: { maintenanceId },
  });

  return comment;
};
