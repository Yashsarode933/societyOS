export const MIN_BOOKING_MINUTES = 60;

export const parseTimeToMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const minutesToTime = (totalMinutes: number): string => {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

export const addMinutesToTime = (time: string, minutes: number): string =>
  minutesToTime(parseTimeToMinutes(time) + minutes);

export const bookingDurationHours = (startTime: string, endTime: string): number => {
  if (!startTime || !endTime) return 0;
  const mins = parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime);
  return mins > 0 ? mins / 60 : 0;
};

export const calculateBookingAmount = (
  pricePerHour: number,
  startTime: string,
  endTime: string
): number => Math.round(pricePerHour * bookingDurationHours(startTime, endTime) * 100) / 100;

export const formatDurationLabel = (hours: number): string => {
  if (hours === 1) return '1 hour';
  if (Number.isInteger(hours)) return `${hours} hours`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m} min`;
  return m > 0 ? `${h}h ${m}m` : `${h} hours`;
};
