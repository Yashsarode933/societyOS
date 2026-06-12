"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateComplaintStatus = exports.getComplaints = exports.createComplaint = void 0;
const client_1 = require("@prisma/client");
const db_1 = require("../../config/db");
const errorHandler_1 = require("../../middleware/errorHandler");
const auditLog_service_1 = require("../audit/auditLog.service");
const events_1 = require("../../sockets/events");
const socket_manager_1 = require("../../sockets/socket.manager");
const notification_service_1 = require("../notifications/notification.service");
const createComplaint = async (data) => {
    const complaint = await db_1.prisma.complaint.create({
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
    await (0, auditLog_service_1.recordAudit)({
        tenantId: data.tenantId,
        userId: data.raisedById,
        action: 'CREATE',
        entity: 'Complaint',
        entityId: complaint.id,
        newValue: { title: complaint.title, category: complaint.category, priority: complaint.priority },
    });
    (0, socket_manager_1.getIO)().to(`society:${data.tenantId}`).emit(events_1.SOCKET_EVENTS.COMPLAINT_CREATED, complaint);
    const managers = await db_1.prisma.user.findMany({
        where: { tenantId: data.tenantId, role: { in: [client_1.Role.MANAGER, client_1.Role.ADMIN] } },
        select: { id: true },
    });
    await Promise.all(managers.map((m) => (0, notification_service_1.createNotification)({
        userId: m.id,
        tenantId: data.tenantId,
        type: 'COMPLAINT_UPDATE',
        title: 'New complaint raised',
        message: `${complaint.raisedBy.firstName} raised: ${complaint.title}`,
        metadata: { complaintId: complaint.id },
    })));
    return complaint;
};
exports.createComplaint = createComplaint;
const getComplaints = async (tenantId, filters) => {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const skip = (page - 1) * limit;
    const where = { tenantId };
    if (filters.status)
        where.status = filters.status;
    if (filters.category)
        where.category = filters.category;
    const [complaints, total] = await Promise.all([
        db_1.prisma.complaint.findMany({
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
        db_1.prisma.complaint.count({ where }),
    ]);
    return { complaints, total, page, totalPages: Math.ceil(total / limit) };
};
exports.getComplaints = getComplaints;
const updateComplaintStatus = async (complaintId, tenantId, data, updatedById) => {
    const complaint = await db_1.prisma.complaint.findFirst({ where: { id: complaintId, tenantId } });
    if (!complaint)
        throw new errorHandler_1.AppError('Complaint not found', 404);
    const updated = await db_1.prisma.complaint.update({
        where: { id: complaintId },
        data: {
            status: data.status,
            assignedToId: data.assignedToId,
            resolvedAt: data.status === 'RESOLVED' ? new Date() : null,
        },
        include: { raisedBy: { select: { id: true, firstName: true, lastName: true } } },
    });
    if (data.comment) {
        const updater = await db_1.prisma.user.findUnique({
            where: { id: updatedById },
            select: { firstName: true, lastName: true },
        });
        await db_1.prisma.complaintComment.create({
            data: {
                complaintId,
                content: data.comment,
                authorName: `${updater?.firstName || 'System'} ${updater?.lastName || ''}`.trim(),
            },
        });
    }
    await (0, auditLog_service_1.recordAudit)({
        tenantId,
        userId: updatedById,
        action: 'UPDATE_STATUS',
        entity: 'Complaint',
        entityId: complaintId,
        oldValue: { status: complaint.status },
        newValue: { status: data.status, assignedToId: data.assignedToId },
    });
    (0, socket_manager_1.getIO)().to(`society:${tenantId}`).emit(events_1.SOCKET_EVENTS.COMPLAINT_UPDATED, updated);
    await (0, notification_service_1.createNotification)({
        userId: updated.raisedBy.id,
        tenantId,
        type: 'COMPLAINT_UPDATE',
        title: 'Complaint status updated',
        message: `Your complaint "${updated.title}" is now ${updated.status}`,
        metadata: { complaintId },
    });
    return updated;
};
exports.updateComplaintStatus = updateComplaintStatus;
//# sourceMappingURL=complaints.service.js.map