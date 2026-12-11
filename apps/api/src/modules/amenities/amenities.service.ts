import { BookingStatus, Role } from '@prisma/client';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { validateBookingSlot } from '../../utils/bookingTime';
import { recordAudit } from '../audit/auditLog.service';
import { createNotification } from '../notifications/notification.service';

export const createAmenity = async (
  tenantId: string,
  data: {
    name: string;
    description?: string;
    capacity?: number;
    openTime?: string;
    closeTime?: string;
    pricePerHour?: number;
    imageUrl?: string;
  },
  actorId: string
) => {
  const amenity = await prisma.amenity.create({ data: { ...data, tenantId } });
  await recordAudit({
    tenantId,
    userId: actorId,
    action: 'CREATE',
    entity: 'Amenity',
    entityId: amenity.id,
    newValue: { name: amenity.name },
  });
  return amenity;
};

export const getAmenities = async (tenantId: string, includeInactive = false) => {
  return prisma.amenity.findMany({
    where: { tenantId, ...(includeInactive ? {} : { isActive: true }) },
    orderBy: { createdAt: 'desc' },
  });
};

export const updateAmenity = async (
  amenityId: string,
  tenantId: string,
  data: {
    name?: string;
    description?: string;
    capacity?: number;
    openTime?: string;
    closeTime?: string;
    pricePerHour?: number;
    imageUrl?: string;
    isActive?: boolean;
  },
  actorId: string
) => {
  const existing = await prisma.amenity.findFirst({ where: { id: amenityId, tenantId } });
  if (!existing) throw new AppError('Amenity not found', 404);

  const amenity = await prisma.amenity.update({
    where: { id: amenityId },
    data,
  });

  await recordAudit({
    tenantId,
    userId: actorId,
    action: 'UPDATE',
    entity: 'Amenity',
    entityId: amenityId,
    oldValue: { name: existing.name, isActive: existing.isActive },
    newValue: data,
  });

  return amenity;
};

export const deactivateAmenity = async (amenityId: string, tenantId: string, actorId: string) => {
  return updateAmenity(amenityId, tenantId, { isActive: false }, actorId);
};

export const bookAmenity = async (data: {
  tenantId: string;
  userId: string;
  amenityId: string;
  date: string;
  startTime: string;
  endTime: string;
  notes?: string;
}) => {
  const amenity = await prisma.amenity.findFirst({
    where: { id: data.amenityId, tenantId: data.tenantId, isActive: true },
  });
  if (!amenity) throw new AppError('Amenity not found', 404);

  const date = new Date(`${data.date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) throw new AppError('Cannot book a date in the past', 400);

  const slotCheck = validateBookingSlot({
    startTime: data.startTime,
    endTime: data.endTime,
    openTime: amenity.openTime,
    closeTime: amenity.closeTime,
    pricePerHour: amenity.pricePerHour,
  });
  if (!slotCheck.valid) {
    throw new AppError(slotCheck.error || 'Invalid booking time', 400);
  }

  const conflict = await prisma.booking.findFirst({
    where: {
      amenityId: data.amenityId,
      tenantId: data.tenantId,
      date,
      status: { in: ['PENDING', 'CONFIRMED'] },
      OR: [{ startTime: { lte: data.endTime }, endTime: { gte: data.startTime } }],
    },
  });
  if (conflict) throw new AppError('Time slot already booked', 409);

  const booking = await prisma.booking.create({
    data: {
      amenityId: data.amenityId,
      userId: data.userId,
      tenantId: data.tenantId,
      date,
      startTime: data.startTime,
      endTime: data.endTime,
      notes: data.notes,
      status: BookingStatus.PENDING,
      totalAmount: slotCheck.totalAmount ?? 0,
    },
    include: {
      amenity: { select: { name: true } },
      user: { select: { firstName: true, lastName: true } },
    },
  });

  await recordAudit({
    tenantId: data.tenantId,
    userId: data.userId,
    action: 'CREATE',
    entity: 'Booking',
    entityId: booking.id,
    newValue: {
      amenityId: data.amenityId,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      totalAmount: slotCheck.totalAmount,
    },
  });

  // Notify managers about new booking (this also emits socket event)
  const managers = await prisma.user.findMany({
    where: { tenantId: data.tenantId, role: { in: [Role.MANAGER, Role.ADMIN] } },
    select: { id: true },
  });
  await Promise.all(
    managers.map((m) =>
      createNotification({
        userId: m.id,
        tenantId: data.tenantId,
        type: 'BOOKING_CONFIRMED',
        title: 'New amenity booking',
        message: `${booking.user.firstName} ${booking.user.lastName} booked ${booking.amenity.name}`,
        metadata: { bookingId: booking.id, amenityId: data.amenityId },
      })
    )
  );

  return booking;
};

export const getBookings = async (
  tenantId: string,
  filters: { status?: BookingStatus; page?: number; limit?: number; userId?: string }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: {
    tenantId: string;
    status?: BookingStatus;
    userId?: string;
  } = { tenantId };
  if (filters.status) where.status = filters.status;
  if (filters.userId) where.userId = filters.userId;

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        amenity: { select: { name: true } },
        user: { select: { firstName: true, lastName: true, flatNumber: true } },
      },
    }),
    prisma.booking.count({ where }),
  ]);

  return { bookings, total, page, totalPages: Math.ceil(total / limit) };
};

export const cancelBooking = async (
  bookingId: string,
  tenantId: string,
  userId: string,
  role: Role
) => {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, tenantId },
  });
  if (!booking) throw new AppError('Booking not found', 404);

  const canCancel =
    booking.userId === userId ||
    role === Role.MANAGER ||
    role === Role.ADMIN ||
    role === Role.SUPER_ADMIN;
  if (!canCancel) throw new AppError('Insufficient permissions', 403);

  const cancelled = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: BookingStatus.CANCELLED },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CANCEL',
    entity: 'Booking',
    entityId: bookingId,
    oldValue: { status: booking.status },
    newValue: { status: BookingStatus.CANCELLED },
  });

  return cancelled;
};

export const checkAvailability = async (tenantId: string, amenityId: string, date: string) => {
  const slots = await prisma.booking.findMany({
    where: {
      tenantId,
      amenityId,
      date: new Date(date),
      status: { in: ['PENDING', 'CONFIRMED'] },
    },
    select: { id: true, startTime: true, endTime: true, status: true },
    orderBy: { startTime: 'asc' },
  });
  return slots;
};
