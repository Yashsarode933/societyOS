export declare const createSociety: (data: {
    name: string;
    slug: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    phone?: string;
    email?: string;
}) => Promise<{
    id: string;
    email: string | null;
    name: string;
    slug: string;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    phone: string | null;
    logoUrl: string | null;
    status: import(".prisma/client").$Enums.TenantStatus;
    plan: import(".prisma/client").$Enums.SubscriptionPlan;
    razorpaySubId: string | null;
    planExpiresAt: Date | null;
    maxMembers: number;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare const getSocietyBySlug: (slug: string) => Promise<{
    id: string;
    email: string | null;
    name: string;
    slug: string;
    address: string | null;
    city: string | null;
    state: string | null;
    phone: string | null;
    logoUrl: string | null;
    status: import(".prisma/client").$Enums.TenantStatus;
    plan: import(".prisma/client").$Enums.SubscriptionPlan;
    _count: {
        users: number;
        complaints: number;
    };
}>;
export declare const getAllSocieties: (page?: number, limit?: number) => Promise<{
    tenants: {
        id: string;
        name: string;
        slug: string;
        city: string | null;
        status: import(".prisma/client").$Enums.TenantStatus;
        plan: import(".prisma/client").$Enums.SubscriptionPlan;
        createdAt: Date;
        _count: {
            users: number;
        };
    }[];
    total: number;
    page: number;
    totalPages: number;
}>;
export declare const updateSociety: (tenantId: string, data: Partial<{
    name: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
    email: string;
    logoUrl: string;
}>) => Promise<{
    id: string;
    email: string | null;
    name: string;
    slug: string;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    phone: string | null;
    logoUrl: string | null;
    status: import(".prisma/client").$Enums.TenantStatus;
    plan: import(".prisma/client").$Enums.SubscriptionPlan;
    razorpaySubId: string | null;
    planExpiresAt: Date | null;
    maxMembers: number;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare const getTenantMembers: (tenantId: string) => Promise<{
    id: string;
    email: string;
    role: import(".prisma/client").$Enums.Role;
    phone: string | null;
    createdAt: Date;
    firstName: string;
    lastName: string;
    isEmailVerified: boolean;
    flatNumber: string | null;
    block: string | null;
    floor: number | null;
    lastLoginAt: Date | null;
}[]>;
export declare const getSocietyStats: (tenantId: string) => Promise<{
    totalMembers: number;
    openComplaints: number;
    pendingPayments: number;
    upcomingBookings: number;
}>;
//# sourceMappingURL=societies.service.d.ts.map