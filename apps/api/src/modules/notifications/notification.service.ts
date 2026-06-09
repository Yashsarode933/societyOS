import { NotificationType } from '@prisma/client';
import { prisma } from '../../config/db';
import { getIO } from '../../sockets/socket.manager';
import { SOCKET_EVENTS } from '../../sockets/events';

export const createNotification = async (data: {
  userId: string;
  tenantId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: object;
}) => {
  const notification = await prisma.notification.create({
    data: {
      userId: data.userId,
      tenantId: data.tenantId,
      type: data.type,
      title: data.title,
      message: data.message,
      metadata: data.metadata,
    },
  });

  const io = getIO();
  io.to(`society:${data.tenantId}`).emit(SOCKET_EVENTS.NOTIFICATION, notification);
  return notification;
};

export const getUserNotifications = async (
  userId: string,
  tenantId: string,
  page = 1,
  limit = 20
) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));
  const skip = (safePage - 1) * safeLimit;

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId, tenantId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: safeLimit,
    }),
    prisma.notification.count({ where: { userId, tenantId } }),
    prisma.notification.count({ where: { userId, tenantId, isRead: false } }),
  ]);

  return {
    notifications,
    total,
    unreadCount,
    page: safePage,
    totalPages: Math.ceil(total / safeLimit),
  };
};

export const markAllRead = async (userId: string, tenantId: string) => {
  await prisma.notification.updateMany({
    where: { userId, tenantId, isRead: false },
    data: { isRead: true },
  });
};

