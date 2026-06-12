"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBookingSlot = exports.calculateBookingAmount = exports.bookingDurationHours = exports.bookingDurationMinutes = exports.addMinutesToTime = exports.minutesToTime = exports.parseTimeToMinutes = exports.MIN_BOOKING_MINUTES = void 0;
exports.MIN_BOOKING_MINUTES = 60;
const parseTimeToMinutes = (time) => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(time);
    if (!match)
        throw new Error('Invalid time format');
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        throw new Error('Invalid time value');
    }
    return hours * 60 + minutes;
};
exports.parseTimeToMinutes = parseTimeToMinutes;
const minutesToTime = (totalMinutes) => {
    const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
    const hours = Math.floor(normalized / 60);
    const minutes = normalized % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};
exports.minutesToTime = minutesToTime;
const addMinutesToTime = (time, minutes) => (0, exports.minutesToTime)((0, exports.parseTimeToMinutes)(time) + minutes);
exports.addMinutesToTime = addMinutesToTime;
const bookingDurationMinutes = (startTime, endTime) => (0, exports.parseTimeToMinutes)(endTime) - (0, exports.parseTimeToMinutes)(startTime);
exports.bookingDurationMinutes = bookingDurationMinutes;
const bookingDurationHours = (startTime, endTime) => (0, exports.bookingDurationMinutes)(startTime, endTime) / 60;
exports.bookingDurationHours = bookingDurationHours;
const calculateBookingAmount = (pricePerHour, startTime, endTime) => {
    const hours = (0, exports.bookingDurationHours)(startTime, endTime);
    return Math.round(pricePerHour * hours * 100) / 100;
};
exports.calculateBookingAmount = calculateBookingAmount;
const validateBookingSlot = (params) => {
    const minDuration = params.minDurationMinutes ?? exports.MIN_BOOKING_MINUTES;
    let startMinutes;
    let endMinutes;
    let openMinutes;
    let closeMinutes;
    try {
        startMinutes = (0, exports.parseTimeToMinutes)(params.startTime);
        endMinutes = (0, exports.parseTimeToMinutes)(params.endTime);
        openMinutes = (0, exports.parseTimeToMinutes)(params.openTime);
        closeMinutes = (0, exports.parseTimeToMinutes)(params.closeTime);
    }
    catch {
        return { valid: false, error: 'Invalid time format. Use HH:mm.' };
    }
    if (startMinutes < openMinutes) {
        return { valid: false, error: `Start time must be at or after ${params.openTime}` };
    }
    if (endMinutes > closeMinutes) {
        return { valid: false, error: `End time must be at or before ${params.closeTime}` };
    }
    if (endMinutes <= startMinutes) {
        return { valid: false, error: 'End time must be after start time' };
    }
    const durationMinutes = endMinutes - startMinutes;
    if (durationMinutes < minDuration) {
        const minHours = minDuration / 60;
        return {
            valid: false,
            error: `Minimum booking duration is ${minHours} hour${minHours === 1 ? '' : 's'}`,
        };
    }
    const durationHours = durationMinutes / 60;
    const totalAmount = Math.round(params.pricePerHour * durationHours * 100) / 100;
    return { valid: true, durationHours, totalAmount };
};
exports.validateBookingSlot = validateBookingSlot;
//# sourceMappingURL=bookingTime.js.map