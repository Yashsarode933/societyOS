import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';

export const createParkingSlot = async (
  tenantId: string,
  data: { slotNumber: string; type?: string },
  userId: string
) => {
  const slot = await prisma.parkingSlot.create({
    data: {
      slotNumber: data.slotNumber,
      type: data.type as any || 'RESIDENT',
      tenantId,
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'ParkingSlot',
    entityId: slot.id,
    newValue: { slotNumber: slot.slotNumber },
  });

  return slot;
};

export const getParkingSlots = async (
  tenantId: string,
  filters: {
    type?: string;
    isOccupied?: boolean;
    userId?: string;
  }
) => {
  const where: any = { tenantId };
  if (filters.type) where.type = filters.type;
  if (filters.isOccupied !== undefined) where.isOccupied = filters.isOccupied;
  if (filters.userId) where.userId = filters.userId;

  const slots = await prisma.parkingSlot.findMany({
    where,
    orderBy: { slotNumber: 'asc' },
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  return slots;
};

export const assignParkingSlot = async (
  slotId: string,
  tenantId: string,
  data: {
    vehicleMake?: string;
    vehicleModel?: string;
    vehicleNumber?: string;
  },
  userId: string
) => {
  const slot = await prisma.parkingSlot.findFirst({
    where: { id: slotId, tenantId },
  });

  if (!slot) throw new AppError('Parking slot not found', 404);
  if (slot.isOccupied) throw new AppError('Slot already occupied', 400);

  const updated = await prisma.parkingSlot.update({
    where: { id: slotId },
    data: {
      isOccupied: true,
      userId,
      vehicleMake: data.vehicleMake,
      vehicleModel: data.vehicleModel,
      vehicleNumber: data.vehicleNumber,
    },
    include: {
      user: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'ASSIGN',
    entity: 'ParkingSlot',
    entityId: slotId,
    newValue: { isOccupied: true, vehicleNumber: data.vehicleNumber },
  });

  return updated;
};

export const releaseParkingSlot = async (
  slotId: string,
  tenantId: string,
  userId: string
) => {
  const slot = await prisma.parkingSlot.findFirst({
    where: { id: slotId, tenantId },
  });

  if (!slot) throw new AppError('Parking slot not found', 404);
  if (!slot.isOccupied) throw new AppError('Slot already vacant', 400);

  const updated = await prisma.parkingSlot.update({
    where: { id: slotId },
    data: {
      isOccupied: false,
      userId: null,
      vehicleMake: null,
      vehicleModel: null,
      vehicleNumber: null,
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'RELEASE',
    entity: 'ParkingSlot',
    entityId: slotId,
    oldValue: { isOccupied: true },
    newValue: { isOccupied: false },
  });

  return updated;
};

export const deleteParkingSlot = async (
  id: string,
  tenantId: string,
  userId: string
) => {
  const slot = await prisma.parkingSlot.findFirst({
    where: { id, tenantId },
  });

  if (!slot) throw new AppError('Parking slot not found', 404);

  await prisma.parkingSlot.delete({ where: { id } });

  await recordAudit({
    tenantId,
    userId,
    action: 'DELETE',
    entity: 'ParkingSlot',
    entityId: id,
    oldValue: { slotNumber: slot.slotNumber },
  });

  return slot;
};