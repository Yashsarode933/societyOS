"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteDocument = exports.updateDocument = exports.getDocumentById = exports.getDocuments = exports.createDocument = void 0;
const db_1 = require("../../config/db");
const errorHandler_1 = require("../../middleware/errorHandler");
const auditLog_service_1 = require("../audit/auditLog.service");
const createDocument = async (data) => {
    const doc = await db_1.prisma.document.create({
        data: {
            name: data.name,
            description: data.description,
            fileUrl: data.fileUrl,
            fileType: data.fileType,
            fileSize: data.fileSize,
            tenantId: data.tenantId,
            uploadedById: data.uploadedById,
            category: data.category || 'general',
            isPublic: data.isPublic || false,
        },
    });
    await (0, auditLog_service_1.recordAudit)({
        tenantId: data.tenantId,
        userId: data.uploadedById,
        action: 'CREATE',
        entity: 'Document',
        entityId: doc.id,
        newValue: { name: doc.name, fileUrl: doc.fileUrl },
    });
    return doc;
};
exports.createDocument = createDocument;
const getDocuments = async (tenantId, filters, requester) => {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const skip = (page - 1) * limit;
    const where = { tenantId };
    if (filters.category)
        where.category = filters.category;
    const [docs, total] = await Promise.all([
        db_1.prisma.document.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { uploadedBy: { select: { id: true, firstName: true, lastName: true } } },
        }),
        db_1.prisma.document.count({ where }),
    ]);
    return { documents: docs, total, page, totalPages: Math.ceil(total / limit) };
};
exports.getDocuments = getDocuments;
const getDocumentById = async (id, tenantId) => {
    const doc = await db_1.prisma.document.findFirst({ where: { id, tenantId } });
    if (!doc)
        throw new errorHandler_1.AppError('Document not found', 404);
    return doc;
};
exports.getDocumentById = getDocumentById;
const updateDocument = async (id, tenantId, data, updatedById) => {
    const existing = await db_1.prisma.document.findFirst({ where: { id, tenantId } });
    if (!existing)
        throw new errorHandler_1.AppError('Document not found', 404);
    const updated = await db_1.prisma.document.update({
        where: { id },
        data: {
            name: data.name ?? existing.name,
            description: data.description ?? existing.description,
            category: data.category ?? existing.category,
            isPublic: data.isPublic ?? existing.isPublic,
        },
    });
    await (0, auditLog_service_1.recordAudit)({
        tenantId,
        userId: updatedById,
        action: 'UPDATE',
        entity: 'Document',
        entityId: id,
        oldValue: { name: existing.name, description: existing.description },
        newValue: { name: updated.name, description: updated.description },
    });
    return updated;
};
exports.updateDocument = updateDocument;
const deleteDocument = async (id, tenantId, deletedById) => {
    const existing = await db_1.prisma.document.findFirst({ where: { id, tenantId } });
    if (!existing)
        throw new errorHandler_1.AppError('Document not found', 404);
    await db_1.prisma.document.delete({ where: { id } });
    await (0, auditLog_service_1.recordAudit)({
        tenantId,
        userId: deletedById,
        action: 'DELETE',
        entity: 'Document',
        entityId: id,
        oldValue: { name: existing.name, fileUrl: existing.fileUrl },
    });
    return true;
};
exports.deleteDocument = deleteDocument;
//# sourceMappingURL=documents.service.js.map