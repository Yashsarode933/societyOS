import { Role } from '@prisma/client';
interface TokenPayload {
    id: string;
    email: string;
    role: Role;
    tenantId: string | null;
}
export declare const generateAccessToken: (payload: TokenPayload) => string;
export declare const generateRefreshToken: (userId: string) => Promise<string>;
export declare const verifyRefreshToken: (token: string) => Promise<{
    user: {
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
    } & {
        tenantId: string;
        id: string;
        email: string;
        role: import(".prisma/client").$Enums.Role;
        phone: string | null;
        createdAt: Date;
        updatedAt: Date;
        password: string | null;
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
} & {
    userId: string;
    id: string;
    createdAt: Date;
    expiresAt: Date;
    token: string;
    revokedAt: Date | null;
}>;
export declare const revokeRefreshToken: (token: string) => Promise<void>;
export declare const revokeAllUserTokens: (userId: string) => Promise<void>;
export declare const cacheOTP: (key: string, value: string, ttlSeconds?: number) => Promise<void>;
export declare const readOTP: (key: string) => Promise<string | null>;
export declare const deleteOTP: (key: string) => Promise<void>;
export declare const verifyOTP: (key: string, value: string) => Promise<boolean>;
export {};
//# sourceMappingURL=token.service.d.ts.map