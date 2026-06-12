export declare const createAnnouncement: (data: {
    title: string;
    content: string;
    tenantId: string;
    authorName: string;
    createdById: string;
    isPinned?: boolean;
    expiresAt?: Date | null;
}) => Promise<{
    tenantId: string;
    id: string;
    createdAt: Date;
    updatedAt: Date;
    title: string;
    content: string;
    authorName: string;
    isPinned: boolean;
    expiresAt: Date | null;
}>;
export declare const listAnnouncements: (tenantId: string, filters: {
    page?: number;
    limit?: number;
    onlyActive?: boolean;
}) => Promise<{
    announcements: {
        tenantId: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        content: string;
        authorName: string;
        isPinned: boolean;
        expiresAt: Date | null;
    }[];
    total: number;
    page: number;
    totalPages: number;
}>;
export declare const getAnnouncementById: (id: string, tenantId: string) => Promise<{
    tenantId: string;
    id: string;
    createdAt: Date;
    updatedAt: Date;
    title: string;
    content: string;
    authorName: string;
    isPinned: boolean;
    expiresAt: Date | null;
}>;
export declare const updateAnnouncement: (id: string, tenantId: string, data: {
    title?: string;
    content?: string;
    isPinned?: boolean;
    expiresAt?: Date | null;
}, updatedById: string) => Promise<{
    tenantId: string;
    id: string;
    createdAt: Date;
    updatedAt: Date;
    title: string;
    content: string;
    authorName: string;
    isPinned: boolean;
    expiresAt: Date | null;
}>;
export declare const deleteAnnouncement: (id: string, tenantId: string, deletedById: string) => Promise<boolean>;
//# sourceMappingURL=announcements.service.d.ts.map