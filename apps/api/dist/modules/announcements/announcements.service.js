"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAnnouncement = exports.updateAnnouncement = exports.getAnnouncementById = exports.listAnnouncements = exports.createAnnouncement = void 0;
const db_1 = require("../../config/db");
const errorHandler_1 = require("../../middleware/errorHandler");
const auditLog_service_1 = require("../audit/auditLog.service");
const socket_manager_1 = require("../../sockets/socket.manager");
const events_1 = require("../../sockets/events");
const createAnnouncement = async (data) => {
    const a = await db_1.prisma.announcement.create({
        data: {
            title: data.title,
            content: data.content,
            tenantId: data.tenantId,
            authorName: data.authorName,
            isPinned: data.isPinned || false,
            expiresAt: data.expiresAt || null,
        },
    });
    await (0, auditLog_service_1.recordAudit)({
        tenantId: data.tenantId,
        userId: data.createdById,
        action: 'CREATE',
        entity: 'Announcement',
        entityId: a.id,
        newValue: { title: a.title },
    });
    // emit socket event to tenant room
    try {
        (0, socket_manager_1.getIO)().to(`society:${data.tenantId}`).emit(events_1.SOCKET_EVENTS.ANNOUNCEMENT, a);
    }
    catch (e) {
        // ignore socket errors
    }
    return a;
};
exports.createAnnouncement = createAnnouncement;
const listAnnouncements = async (tenantId, filters) => {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const skip = (page - 1) * limit;
    const where = { tenantId };
    if (filters.onlyActive) {
        where.OR = [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } },
        ];
    }
    const [anns, total] = await Promise.all([
        db_1.prisma.announcement.findMany({
            where,
            skip,
            take: limit,
            orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        }),
        db_1.prisma.announcement.count({ where }),
    ]);
    return { announcements: anns, total, page, totalPages: Math.ceil(total / limit) };
};
exports.listAnnouncements = listAnnouncements;
const getAnnouncementById = async (id, tenantId) => {
    const a = await db_1.prisma.announcement.findFirst({ where: { id, tenantId } });
    if (!a)
        throw new errorHandler_1.AppError('Announcement not found', 404);
    return a;
};
exports.getAnnouncementById = getAnnouncementById;
const updateAnnouncement = async (id, tenantId, data, updatedById) => {
    const existing = await db_1.prisma.announcement.findFirst({ where: { id, tenantId } });
    if (!existing)
        throw new errorHandler_1.AppError('Announcement not found', 404);
    const updated = await db_1.prisma.announcement.update({
        where: { id },
        data: {
            title: data.title ?? existing.title,
            content: data.content ?? existing.content,
            isPinned: data.isPinned ?? existing.isPinned,
            expiresAt: data.expiresAt ?? existing.expiresAt,
        },
    });
    await (0, auditLog_service_1.recordAudit)({
        tenantId,
        userId: updatedById,
        action: 'UPDATE',
        entity: 'Announcement',
        entityId: id,
        oldValue: { title: existing.title, content: existing.content },
        newValue: { title: updated.title, content: updated.content },
    });
    try {
        (0, socket_manager_1.getIO)().to(`society:${tenantId}`).emit(events_1.SOCKET_EVENTS.ANNOUNCEMENT, updated);
    }
    catch { }
    return updated;
};
exports.updateAnnouncement = updateAnnouncement;
const deleteAnnouncement = async (id, tenantId, deletedById) => {
    const existing = await db_1.prisma.announcement.findFirst({ where: { id, tenantId } });
    if (!existing)
        throw new errorHandler_1.AppError('Announcement not found', 404);
    await db_1.prisma.announcement.delete({ where: { id } });
    await (0, auditLog_service_1.recordAudit)({ tenantId, userId: deletedById, action: 'DELETE', entity: 'Announcement', entityId: id, oldValue: { title: existing.title } });
    try {
        (0, socket_manager_1.getIO)().to(`society:${tenantId}`).emit(events_1.SOCKET_EVENTS.ANNOUNCEMENT, { id, deleted: true });
    }
    catch { }
    return true;
};
exports.deleteAnnouncement = deleteAnnouncement;
//# sourceMappingURL=announcements.service.js.map