"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkAvailability = exports.cancelBooking = exports.getBookings = exports.bookAmenity = exports.getAmenities = exports.createAmenity = void 0;
const client_1 = require("@prisma/client");
const db_1 = require("../../config/db");
const errorHandler_1 = require("../../middleware/errorHandler");
const bookingTime_1 = require("../../utils/bookingTime");
const auditLog_service_1 = require("../audit/auditLog.service");
const events_1 = require("../../sockets/events");
const socket_manager_1 = require("../../sockets/socket.manager");
const createAmenity = async (tenantId, data) => {
    return db_1.prisma.amenity.create({ data: { ...data, tenantId } });
};
exports.createAmenity = createAmenity;
const getAmenities = async (tenantId) => {
    return db_1.prisma.amenity.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
    });
};
exports.getAmenities = getAmenities;
const bookAmenity = async (data) => {
    const amenity = await db_1.prisma.amenity.findFirst({
        where: { id: data.amenityId, tenantId: data.tenantId, isActive: true },
    });
    if (!amenity)
        throw new errorHandler_1.AppError('Amenity not found', 404);
    const date = new Date(`${data.date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today)
        throw new errorHandler_1.AppError('Cannot book a date in the past', 400);
    const slotCheck = (0, bookingTime_1.validateBookingSlot)({
        startTime: data.startTime,
        endTime: data.endTime,
        openTime: amenity.openTime,
        closeTime: amenity.closeTime,
        pricePerHour: amenity.pricePerHour,
    });
    if (!slotCheck.valid) {
        throw new errorHandler_1.AppError(slotCheck.error || 'Invalid booking time', 400);
    }
    const conflict = await db_1.prisma.booking.findFirst({
        where: {
            amenityId: data.amenityId,
            tenantId: data.tenantId,
            date,
            status: { in: ['PENDING', 'CONFIRMED'] },
            OR: [{ startTime: { lte: data.endTime }, endTime: { gte: data.startTime } }],
        },
    });
    if (conflict)
        throw new errorHandler_1.AppError('Time slot already booked', 409);
    const booking = await db_1.prisma.booking.create({
        data: {
            amenityId: data.amenityId,
            userId: data.userId,
            tenantId: data.tenantId,
            date,
            startTime: data.startTime,
            endTime: data.endTime,
            notes: data.notes,
            status: client_1.BookingStatus.PENDING,
            totalAmount: slotCheck.totalAmount ?? 0,
        },
        include: {
            amenity: { select: { name: true } },
            user: { select: { firstName: true, lastName: true } },
        },
    });
    await (0, auditLog_service_1.recordAudit)({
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
    (0, socket_manager_1.getIO)().to(`society:${data.tenantId}`).emit(events_1.SOCKET_EVENTS.BOOKING_CONFIRMED, booking);
    return booking;
};
exports.bookAmenity = bookAmenity;
const getBookings = async (tenantId, filters) => {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const skip = (page - 1) * limit;
    const where = { tenantId };
    if (filters.status)
        where.status = filters.status;
    if (filters.userId)
        where.userId = filters.userId;
    const [bookings, total] = await Promise.all([
        db_1.prisma.booking.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                amenity: { select: { name: true } },
                user: { select: { firstName: true, lastName: true, flatNumber: true } },
            },
        }),
        db_1.prisma.booking.count({ where }),
    ]);
    return { bookings, total, page, totalPages: Math.ceil(total / limit) };
};
exports.getBookings = getBookings;
const cancelBooking = async (bookingId, tenantId, userId, role) => {
    const booking = await db_1.prisma.booking.findFirst({
        where: { id: bookingId, tenantId },
    });
    if (!booking)
        throw new errorHandler_1.AppError('Booking not found', 404);
    const canCancel = booking.userId === userId ||
        role === client_1.Role.MANAGER ||
        role === client_1.Role.ADMIN ||
        role === client_1.Role.SUPER_ADMIN;
    if (!canCancel)
        throw new errorHandler_1.AppError('Insufficient permissions', 403);
    const cancelled = await db_1.prisma.booking.update({
        where: { id: bookingId },
        data: { status: client_1.BookingStatus.CANCELLED },
    });
    await (0, auditLog_service_1.recordAudit)({
        tenantId,
        userId,
        action: 'CANCEL',
        entity: 'Booking',
        entityId: bookingId,
        oldValue: { status: booking.status },
        newValue: { status: client_1.BookingStatus.CANCELLED },
    });
    return cancelled;
};
exports.cancelBooking = cancelBooking;
const checkAvailability = async (tenantId, amenityId, date) => {
    const slots = await db_1.prisma.booking.findMany({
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
exports.checkAvailability = checkAvailability;
//# sourceMappingURL=amenities.service.js.map