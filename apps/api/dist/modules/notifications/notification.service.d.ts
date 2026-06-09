import { NotificationType } from '@prisma/client';
export declare const createNotification: (data: {
    userId: string;
    tenantId: string;
    type: NotificationType;
    title: string;
    message: string;
    metadata?: object;
}) => Promise<{
    message: string;
    tenantId: string;
    userId: string;
    id: string;
    createdAt: Date;
    title: string;
    type: import(".prisma/client").$Enums.NotificationType;
    isRead: boolean;
    metadata: import("@prisma/client/runtime/library").JsonValue | null;
}>;
export declare const getUserNotifications: (userId: string, tenantId: string, page?: number, limit?: number) => Promise<{
    notifications: {
        message: string;
        tenantId: string;
        userId: string;
        id: string;
        createdAt: Date;
        title: string;
        type: import(".prisma/client").$Enums.NotificationType;
        isRead: boolean;
        metadata: import("@prisma/client/runtime/library").JsonValue | null;
    }[];
    total: number;
    unreadCount: number;
    page: number;
    totalPages: number;
}>;
export declare const markAllRead: (userId: string, tenantId: string) => Promise<void>;
//# sourceMappingURL=notification.service.d.ts.map