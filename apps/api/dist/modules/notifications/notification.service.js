"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.markAllRead = exports.getUserNotifications = exports.createNotification = void 0;
const db_1 = require("../../config/db");
const socket_manager_1 = require("../../sockets/socket.manager");
const events_1 = require("../../sockets/events");
const createNotification = async (data) => {
    const notification = await db_1.prisma.notification.create({
        data: {
            userId: data.userId,
            tenantId: data.tenantId,
            type: data.type,
            title: data.title,
            message: data.message,
            metadata: data.metadata,
        },
    });
    const io = (0, socket_manager_1.getIO)();
    io.to(`society:${data.tenantId}`).emit(events_1.SOCKET_EVENTS.NOTIFICATION, notification);
    return notification;
};
exports.createNotification = createNotification;
const getUserNotifications = async (userId, tenantId, page = 1, limit = 20) => {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;
    const [notifications, total, unreadCount] = await Promise.all([
        db_1.prisma.notification.findMany({
            where: { userId, tenantId },
            orderBy: { createdAt: 'desc' },
            skip,
            take: safeLimit,
        }),
        db_1.prisma.notification.count({ where: { userId, tenantId } }),
        db_1.prisma.notification.count({ where: { userId, tenantId, isRead: false } }),
    ]);
    return {
        notifications,
        total,
        unreadCount,
        page: safePage,
        totalPages: Math.ceil(total / safeLimit),
    };
};
exports.getUserNotifications = getUserNotifications;
const markAllRead = async (userId, tenantId) => {
    await db_1.prisma.notification.updateMany({
        where: { userId, tenantId, isRead: false },
        data: { isRead: true },
    });
};
exports.markAllRead = markAllRead;
//# sourceMappingURL=notification.service.js.map