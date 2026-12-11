export const MIN_BOOKING_MINUTES = 60;

export const parseTimeToMinutes = (time: string): number => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) throw new Error('Invalid time format');
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error('Invalid time value');
  }
  return hours * 60 + minutes;
};

export const minutesToTime = (totalMinutes: number): string => {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

export const addMinutesToTime = (time: string, minutes: number): string =>
  minutesToTime(parseTimeToMinutes(time) + minutes);

export const bookingDurationMinutes = (startTime: string, endTime: string): number =>
  parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime);

export const bookingDurationHours = (startTime: string, endTime: string): number =>
  bookingDurationMinutes(startTime, endTime) / 60;

export const calculateBookingAmount = (pricePerHour: number, startTime: string, endTime: string): number => {
  const hours = bookingDurationHours(startTime, endTime);
  return Math.round(pricePerHour * hours * 100) / 100;
};

export interface BookingSlotValidation {
  valid: boolean;
  error?: string;
  durationHours?: number;
  totalAmount?: number;
}

export const validateBookingSlot = (params: {
  startTime: string;
  endTime: string;
  openTime: string;
  closeTime: string;
  pricePerHour: number;
  minDurationMinutes?: number;
}): BookingSlotValidation => {
  const minDuration = params.minDurationMinutes ?? MIN_BOOKING_MINUTES;

  let startMinutes: number;
  let endMinutes: number;
  let openMinutes: number;
  let closeMinutes: number;

  try {
    startMinutes = parseTimeToMinutes(params.startTime);
    endMinutes = parseTimeToMinutes(params.endTime);
    openMinutes = parseTimeToMinutes(params.openTime);
    closeMinutes = parseTimeToMinutes(params.closeTime);
  } catch {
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
