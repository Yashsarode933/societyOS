import { BookingStatus, Role } from '@prisma/client';
export declare const createAmenity: (tenantId: string, data: {
    name: string;
    description?: string;
    capacity?: number;
    openTime?: string;
    closeTime?: string;
    pricePerHour?: number;
    imageUrl?: string;
}) => Promise<{
    tenantId: string;
    id: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
    isActive: boolean;
    description: string | null;
    capacity: number;
    openTime: string;
    closeTime: string;
    pricePerHour: number;
    imageUrl: string | null;
}>;
export declare const getAmenities: (tenantId: string) => Promise<{
    tenantId: string;
    id: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
    isActive: boolean;
    description: string | null;
    capacity: number;
    openTime: string;
    closeTime: string;
    pricePerHour: number;
    imageUrl: string | null;
}[]>;
export declare const bookAmenity: (data: {
    tenantId: string;
    userId: string;
    amenityId: string;
    date: string;
    startTime: string;
    endTime: string;
    notes?: string;
}) => Promise<{
    user: {
        firstName: string;
        lastName: string;
    };
    amenity: {
        name: string;
    };
} & {
    tenantId: string;
    userId: string;
    id: string;
    status: import(".prisma/client").$Enums.BookingStatus;
    createdAt: Date;
    updatedAt: Date;
    amenityId: string;
    date: Date;
    startTime: string;
    endTime: string;
    totalAmount: number;
    notes: string | null;
}>;
export declare const getBookings: (tenantId: string, filters: {
    status?: BookingStatus;
    page?: number;
    limit?: number;
    userId?: string;
}) => Promise<{
    bookings: ({
        user: {
            firstName: string;
            lastName: string;
            flatNumber: string | null;
        };
        amenity: {
            name: string;
        };
    } & {
        tenantId: string;
        userId: string;
        id: string;
        status: import(".prisma/client").$Enums.BookingStatus;
        createdAt: Date;
        updatedAt: Date;
        amenityId: string;
        date: Date;
        startTime: string;
        endTime: string;
        totalAmount: number;
        notes: string | null;
    })[];
    total: number;
    page: number;
    totalPages: number;
}>;
export declare const cancelBooking: (bookingId: string, tenantId: string, userId: string, role: Role) => Promise<{
    tenantId: string;
    userId: string;
    id: string;
    status: import(".prisma/client").$Enums.BookingStatus;
    createdAt: Date;
    updatedAt: Date;
    amenityId: string;
    date: Date;
    startTime: string;
    endTime: string;
    totalAmount: number;
    notes: string | null;
}>;
export declare const checkAvailability: (tenantId: string, amenityId: string, date: string) => Promise<{
    id: string;
    status: import(".prisma/client").$Enums.BookingStatus;
    startTime: string;
    endTime: string;
}[]>;
//# sourceMappingURL=amenities.service.d.ts.map