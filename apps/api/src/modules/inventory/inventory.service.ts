import { InventoryStatus } from '@prisma/client';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';

export const createInventoryItem = async (
  tenantId: string,
  data: {
    amenityId?: string;
    name: string;
    description?: string;
    quantity?: number;
    unit?: string;
    status?: InventoryStatus;
    location?: string;
    purchaseDate?: string;
    warrantyExpiry?: string;
    nextMaintenance?: string;
    notes?: string;
  },
  userId: string
) => {
  if (data.amenityId) {
    const amenity = await prisma.amenity.findFirst({
      where: { id: data.amenityId, tenantId },
    });
    if (!amenity) throw new AppError('Amenity not found', 404);
  }

  const item = await prisma.facilityInventory.create({
    data: {
      ...data,
      tenantId,
      quantity: data.quantity ?? 1,
      unit: data.unit ?? 'pcs',
      status: data.status ?? 'GOOD',
      purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : undefined,
      warrantyExpiry: data.warrantyExpiry ? new Date(data.warrantyExpiry) : undefined,
      nextMaintenance: data.nextMaintenance ? new Date(data.nextMaintenance) : undefined,
    },
    include: {
      amenity: { select: { id: true, name: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'FacilityInventory',
    entityId: item.id,
    newValue: { name: item.name, quantity: item.quantity },
  });

  return item;
};

export const getInventoryItems = async (
  tenantId: string,
  filters: {
    status?: InventoryStatus;
    amenityId?: string;
    page?: number;
    limit?: number;
  }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: any = { tenantId };
  if (filters.status) where.status = filters.status;
  if (filters.amenityId) where.amenityId = filters.amenityId;

  const [items, total] = await Promise.all([
    prisma.facilityInventory.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        amenity: { select: { id: true, name: true } },
      },
    }),
    prisma.facilityInventory.count({ where }),
  ]);

  return { items, total, page, totalPages: Math.ceil(total / limit) };
};

export const getInventoryItemById = async (id: string, tenantId: string) => {
  const item = await prisma.facilityInventory.findFirst({
    where: { id, tenantId },
    include: {
      amenity: { select: { id: true, name: true } },
    },
  });

  if (!item) throw new AppError('Inventory item not found', 404);
  return item;
};

export const updateInventoryItem = async (
  id: string,
  tenantId: string,
  data: {
    amenityId?: string;
    name?: string;
    description?: string;
    quantity?: number;
    unit?: string;
    status?: InventoryStatus;
    location?: string;
    purchaseDate?: string;
    warrantyExpiry?: string;
    nextMaintenance?: string;
    notes?: string;
  },
  userId: string
) => {
  const existing = await prisma.facilityInventory.findFirst({
    where: { id, tenantId },
  });

  if (!existing) throw new AppError('Inventory item not found', 404);

  if (data.amenityId) {
    const amenity = await prisma.amenity.findFirst({
      where: { id: data.amenityId, tenantId },
    });
    if (!amenity) throw new AppError('Amenity not found', 404);
  }

  const updateData: any = { ...data };
  if (data.purchaseDate) updateData.purchaseDate = new Date(data.purchaseDate);
  if (data.warrantyExpiry) updateData.warrantyExpiry = new Date(data.warrantyExpiry);
  if (data.nextMaintenance) updateData.nextMaintenance = new Date(data.nextMaintenance);

  const updated = await prisma.facilityInventory.update({
    where: { id },
    data: updateData,
    include: {
      amenity: { select: { id: true, name: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'UPDATE',
    entity: 'FacilityInventory',
    entityId: id,
    oldValue: { name: existing.name, quantity: existing.quantity, status: existing.status },
    newValue: data,
  });

  return updated;
};

export const deleteInventoryItem = async (id: string, tenantId: string, userId: string) => {
  const item = await prisma.facilityInventory.findFirst({
    where: { id, tenantId },
  });

  if (!item) throw new AppError('Inventory item not found', 404);

  await prisma.facilityInventory.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId,
    action: 'DELETE',
    entity: 'FacilityInventory',
    entityId: id,
    oldValue: { name: item.name },
  });

  return item;
};

export const getInventoryStats = async (tenantId: string) => {
  const [total, byStatus, totalValue] = await Promise.all([
    prisma.facilityInventory.count({ where: { tenantId } }),
    prisma.facilityInventory.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: { status: true },
    }),
    prisma.facilityInventory.count({ where: { tenantId } }),
  ]);

  const statusCounts = byStatus.reduce((acc: any, curr: any) => {
    acc[curr.status] = curr._count.status;
    return acc;
  }, { GOOD: 0, FAIR: 0, POOR: 0, MAINTENANCE: 0, LOST: 0 });

  return {
    total,
    statusCounts,
  };
};