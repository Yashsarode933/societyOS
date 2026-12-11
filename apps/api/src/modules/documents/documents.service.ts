import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';

export const createDocument = async (data: {
  name: string;
  description?: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  tenantId: string;
  uploadedById: string;
  category?: string;
  isPublic?: boolean;
}) => {
  const doc = await prisma.document.create({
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

  await recordAudit({
    tenantId: data.tenantId,
    userId: data.uploadedById,
    action: 'CREATE',
    entity: 'Document',
    entityId: doc.id,
    newValue: { name: doc.name, fileUrl: doc.fileUrl },
  });

  return doc;
};

export const getDocuments = async (
  tenantId: string,
  filters: { category?: string; page?: number; limit?: number },
  requester?: { id?: string; role?: string }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  // Base tenant filter
  const where: any = { tenantId };
  if (filters.category) where.category = filters.category;

  // Permissions:
  // - Unauthenticated users: only public documents
  // - Residents: public documents + documents they uploaded
  // - Manager/Admin/Super Admin: all documents
  if (!requester || !requester.role) {
    where.isPublic = true;
  } else if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(requester.role)) {
    // Resident or other lower-privileged roles
    where.OR = [{ isPublic: true }, { uploadedById: requester.id }];
  }

  const [docs, total] = await Promise.all([
    prisma.document.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { uploadedBy: { select: { id: true, firstName: true, lastName: true } } },
    }),
    prisma.document.count({ where }),
  ]);

  return { documents: docs, total, page, totalPages: Math.ceil(total / limit) };
};

export const getDocumentById = async (id: string, tenantId: string) => {
  const doc = await prisma.document.findFirst({ where: { id, tenantId } });
  if (!doc) throw new AppError('Document not found', 404);
  return doc;
};

export const updateDocument = async (
  id: string,
  tenantId: string,
  data: { name?: string; description?: string; category?: string; isPublic?: boolean },
  updatedById: string
) => {
  const existing = await prisma.document.findFirst({ where: { id, tenantId } });
  if (!existing) throw new AppError('Document not found', 404);

  const updated = await prisma.document.update({
    where: { id },
    data: {
      name: data.name ?? existing.name,
      description: data.description ?? existing.description,
      category: data.category ?? existing.category,
      isPublic: data.isPublic ?? existing.isPublic,
    },
  });

  await recordAudit({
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

export const deleteDocument = async (id: string, tenantId: string, deletedById: string) => {
  const existing = await prisma.document.findFirst({ where: { id, tenantId } });
  if (!existing) throw new AppError('Document not found', 404);

  await prisma.document.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId: deletedById,
    action: 'DELETE',
    entity: 'Document',
    entityId: id,
    oldValue: { name: existing.name, fileUrl: existing.fileUrl },
  });

  return true;
};