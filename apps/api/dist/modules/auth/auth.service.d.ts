export declare const registerUser: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    tenantSlug: string;
    flatNumber?: string;
    block?: string;
}) => Promise<{
    userId: string;
    message: string;
}>;
export declare const loginUser: (data: {
    email: string;
    password: string;
    tenantSlug: string;
}) => Promise<{
    accessToken: string;
    refreshToken: string;
    user: {
        tenantId: string;
        id: string;
        email: string;
        role: import(".prisma/client").$Enums.Role;
        phone: string | null;
        createdAt: Date;
        updatedAt: Date;
        firstName: string;
        lastName: string;
        avatarUrl: string | null;
        isEmailVerified: boolean;
        isActive: boolean;
        flatNumber: string | null;
        block: string | null;
        floor: number | null;
        lastLoginAt: Date | null;
    };
    tenant: {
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
    };
}>;
export declare const refreshAccessToken: (refreshToken: string) => Promise<{
    accessToken: string;
    refreshToken: string;
}>;
export declare const logoutUser: (refreshToken: string, userId: string, tenantId: string) => Promise<void>;
export declare const verifyEmail: (userId: string, otp: string) => Promise<void>;
export declare const forgotPassword: (email: string, tenantSlug: string) => Promise<void>;
export declare const resetPassword: (token: string, newPassword: string) => Promise<void>;
//# sourceMappingURL=auth.service.d.ts.map