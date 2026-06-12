export declare const MIN_BOOKING_MINUTES = 60;
export declare const parseTimeToMinutes: (time: string) => number;
export declare const minutesToTime: (totalMinutes: number) => string;
export declare const addMinutesToTime: (time: string, minutes: number) => string;
export declare const bookingDurationMinutes: (startTime: string, endTime: string) => number;
export declare const bookingDurationHours: (startTime: string, endTime: string) => number;
export declare const calculateBookingAmount: (pricePerHour: number, startTime: string, endTime: string) => number;
export interface BookingSlotValidation {
    valid: boolean;
    error?: string;
    durationHours?: number;
    totalAmount?: number;
}
export declare const validateBookingSlot: (params: {
    startTime: string;
    endTime: string;
    openTime: string;
    closeTime: string;
    pricePerHour: number;
    minDurationMinutes?: number;
}) => BookingSlotValidation;
//# sourceMappingURL=bookingTime.d.ts.map