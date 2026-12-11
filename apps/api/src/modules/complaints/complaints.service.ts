import { ComplaintPriority, ComplaintStatus, Role } from '@prisma/client';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { SOCKET_EVENTS } from '../../sockets/events';
import { getIO } from '../../sockets/socket.manager';
import { createNotification } from '../notifications/notification.service';
import { triggerWebhooks } from '../webhooks/webhook.service';

export const createComplaint = async (data: {
  title: string;
  description: string;
  category: string;
  priority?: ComplaintPriority;
  imageUrls?: string[];
  tenantId: string;
  raisedById: string;
}) => {
  const complaint = await prisma.complaint.create({
    data: {
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority || 'MEDIUM',
      imageUrls: data.imageUrls || [],
      tenantId: data.tenantId,
      raisedById: data.raisedById,
    },
    include: {
      raisedBy: { select: { firstName: true, lastName: true, flatNumber: true } },
    },
  });

  await recordAudit({
    tenantId: data.tenantId,
    userId: data.raisedById,
    action: 'CREATE',
    entity: 'Complaint',
    entityId: complaint.id,
    newValue: { title: complaint.title, category: complaint.category, priority: complaint.priority },
  });

  // Notify managers about new complaint (this also emits socket event)
  const managers = await prisma.user.findMany({
    where: { tenantId: data.tenantId, role: { in: [Role.MANAGER, Role.ADMIN] } },
    select: { id: true },
  });
  await Promise.all(
    managers.map((m) =>
      createNotification({
        userId: m.id,
        tenantId: data.tenantId,
        type: 'COMPLAINT_UPDATE',
        title: 'New complaint raised',
        message: `${complaint.raisedBy.firstName} raised: ${complaint.title}`,
        metadata: { complaintId: complaint.id },
      })
    )
  );

  return complaint;
};

export const getComplaints = async (
  tenantId: string,
  filters: { status?: ComplaintStatus; category?: string; page?: number; limit?: number }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: {
    tenantId: string;
    status?: ComplaintStatus;
    category?: string;
  } = { tenantId };
  if (filters.status) where.status = filters.status;
  if (filters.category) where.category = filters.category;

  const [complaints, total] = await Promise.all([
    prisma.complaint.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        raisedBy: {
          select: { firstName: true, lastName: true, flatNumber: true, avatarUrl: true },
        },
        assignedTo: { select: { firstName: true, lastName: true } },
        _count: { select: { comments: true } },
      },
    }),
    prisma.complaint.count({ where }),
  ]);

  return { complaints, total, page, totalPages: Math.ceil(total / limit) };
};

export const updateComplaintStatus = async (
  complaintId: string,
  tenantId: string,
  data: { status: ComplaintStatus; assignedToId?: string; comment?: string },
  updatedById: string
) => {
  const complaint = await prisma.complaint.findFirst({ where: { id: complaintId, tenantId } });
  if (!complaint) throw new AppError('Complaint not found', 404);

  const updated = await prisma.complaint.update({
    where: { id: complaintId },
    data: {
      status: data.status,
      assignedToId: data.assignedToId,
      resolvedAt: data.status === 'RESOLVED' ? new Date() : null,
    },
    include: { raisedBy: { select: { id: true, firstName: true, lastName: true } } },
  });

  if (data.comment) {
    const updater = await prisma.user.findUnique({
      where: { id: updatedById },
      select: { firstName: true, lastName: true },
    });
    await prisma.complaintComment.create({
      data: {
        complaintId,
        content: data.comment,
        authorName: `${updater?.firstName || 'System'} ${updater?.lastName || ''}`.trim(),
      },
    });
  }

  await recordAudit({
    tenantId,
    userId: updatedById,
    action: 'UPDATE_STATUS',
    entity: 'Complaint',
    entityId: complaintId,
    oldValue: { status: complaint.status },
    newValue: { status: data.status, assignedToId: data.assignedToId },
  });

  getIO().to(`society:${tenantId}`).emit(SOCKET_EVENTS.COMPLAINT_UPDATED, updated);

  // Trigger webhooks
  triggerWebhooks(tenantId, 'COMPLAINT_UPDATED', {
    complaintId: updated.id,
    title: updated.title,
    status: updated.status,
    assignedTo: updated.assignedToId,
    resolvedAt: updated.resolvedAt,
  }).catch(() => {});

  await createNotification({
    userId: updated.raisedBy.id,
    tenantId,
    type: 'COMPLAINT_UPDATE',
    title: 'Complaint status updated',
    message: `Your complaint "${updated.title}" is now ${updated.status}`,
    metadata: { complaintId },
  });

  return updated;
};

export const getComplaintComments = async (complaintId: string, tenantId: string) => {
  const complaint = await prisma.complaint.findFirst({
    where: { id: complaintId, tenantId },
    select: { id: true },
  });
  if (!complaint) throw new AppError('Complaint not found', 404);

  return prisma.complaintComment.findMany({
    where: { complaintId },
    orderBy: { createdAt: 'asc' },
  });
};

export const addComplaintComment = async (
  complaintId: string,
  tenantId: string,
  userId: string,
  content: string
) => {
  const complaint = await prisma.complaint.findFirst({
    where: { id: complaintId, tenantId },
    select: { id: true },
  });
  if (!complaint) throw new AppError('Complaint not found', 404);

  const author = await prisma.user.findUnique({
    where: { id: userId },
    select: { firstName: true, lastName: true },
  });

  const comment = await prisma.complaintComment.create({
    data: {
      complaintId,
      content,
      authorName: `${author?.firstName || 'User'} ${author?.lastName || ''}`.trim(),
    },
  });

  return comment;
};
