import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { getIO } from '../../sockets/socket.manager';
import { SOCKET_EVENTS } from '../../sockets/events';
import { cacheService, cacheKeys } from '../../utils/cache';

export const createAnnouncement = async (data: {
  title: string;
  content: string;
  tenantId: string;
  authorName: string;
  createdById: string;
  isPinned?: boolean;
  expiresAt?: Date | null;
}) => {
  const a = await prisma.announcement.create({
    data: {
      title: data.title,
      content: data.content,
      tenantId: data.tenantId,
      authorName: data.authorName,
      isPinned: data.isPinned || false,
      expiresAt: data.expiresAt || null,
    },
  });

  // Invalidate cache
  await cacheService.del(cacheKeys.tenantAnnouncements(data.tenantId));

  await recordAudit({
    tenantId: data.tenantId,
    userId: data.createdById,
    action: 'CREATE',
    entity: 'Announcement',
    entityId: a.id,
    newValue: { title: a.title },
  });

  // emit socket event to tenant room
  try {
    getIO().to(`society:${data.tenantId}`).emit(SOCKET_EVENTS.ANNOUNCEMENT, a);
  } catch (e) {
    // ignore socket errors
  }

  return a;
};

export const listAnnouncements = async (
  tenantId: string,
  filters: { page?: number; limit?: number; onlyActive?: boolean }
) => {
  const cacheKey = cacheKeys.tenantAnnouncements(tenantId);
  const cached = await cacheService.get<{ announcements: unknown[]; total: number; page: number; totalPages: number }>(cacheKey);
  if (cached && filters.page === 1 && !filters.onlyActive) {
    return cached;
  }

  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: any = { tenantId };
  if (filters.onlyActive) {
    where.OR = [
      { expiresAt: null },
      { expiresAt: { gt: new Date() } },
    ];
  }

  const [anns, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.announcement.count({ where }),
  ]);

  const result = { announcements: anns, total, page, totalPages: Math.ceil(total / limit) };

  // Cache only first page without filters
  if (page === 1 && !filters.onlyActive) {
    await cacheService.set(cacheKey, result, 300);
  }

  return result;
};

export const getAnnouncementById = async (id: string, tenantId: string) => {
  const a = await prisma.announcement.findFirst({ where: { id, tenantId } });
  if (!a) throw new AppError('Announcement not found', 404);
  return a;
};

export const updateAnnouncement = async (
  id: string,
  tenantId: string,
  data: { title?: string; content?: string; isPinned?: boolean; expiresAt?: Date | null },
  updatedById: string
) => {
  const existing = await prisma.announcement.findFirst({ where: { id, tenantId } });
  if (!existing) throw new AppError('Announcement not found', 404);

  const updated = await prisma.announcement.update({
    where: { id },
    data: {
      title: data.title ?? existing.title,
      content: data.content ?? existing.content,
      isPinned: data.isPinned ?? existing.isPinned,
      expiresAt: data.expiresAt ?? existing.expiresAt,
    },
  });

  await recordAudit({
    tenantId,
    userId: updatedById,
    action: 'UPDATE',
    entity: 'Announcement',
    entityId: id,
    oldValue: { title: existing.title, content: existing.content },
    newValue: { title: updated.title, content: updated.content },
  });

  try { getIO().to(`society:${tenantId}`).emit(SOCKET_EVENTS.ANNOUNCEMENT, updated); } catch {}

  // Invalidate cache
  await cacheService.del(cacheKeys.tenantAnnouncements(tenantId));

  return updated;
};
export const deleteAnnouncement = async (id: string, tenantId: string, deletedById: string) => {
  const existing = await prisma.announcement.findFirst({ where: { id, tenantId } });
  if (!existing) throw new AppError('Announcement not found', 404);
  await prisma.announcement.delete({ where: { id } });
  await recordAudit({ tenantId, userId: deletedById, action: 'DELETE', entity: 'Announcement', entityId: id, oldValue: { title: existing.title } });
  try { getIO().to(`society:${tenantId}`).emit(SOCKET_EVENTS.ANNOUNCEMENT, { id, deleted: true }); } catch {}

  // Invalidate cache
  await cacheService.del(cacheKeys.tenantAnnouncements(tenantId));

  return true;
};
