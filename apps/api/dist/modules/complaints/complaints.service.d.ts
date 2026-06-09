import { ComplaintPriority, ComplaintStatus } from '@prisma/client';
export declare const createComplaint: (data: {
    title: string;
    description: string;
    category: string;
    priority?: ComplaintPriority;
    imageUrls?: string[];
    tenantId: string;
    raisedById: string;
}) => Promise<{
    raisedBy: {
        firstName: string;
        lastName: string;
        flatNumber: string | null;
    };
} & {
    tenantId: string;
    id: string;
    status: import(".prisma/client").$Enums.ComplaintStatus;
    createdAt: Date;
    updatedAt: Date;
    title: string;
    description: string;
    category: string;
    priority: import(".prisma/client").$Enums.ComplaintPriority;
    raisedById: string;
    assignedToId: string | null;
    resolvedAt: Date | null;
    imageUrls: string[];
}>;
export declare const getComplaints: (tenantId: string, filters: {
    status?: ComplaintStatus;
    category?: string;
    page?: number;
    limit?: number;
}) => Promise<{
    complaints: ({
        _count: {
            comments: number;
        };
        raisedBy: {
            firstName: string;
            lastName: string;
            avatarUrl: string | null;
            flatNumber: string | null;
        };
        assignedTo: {
            firstName: string;
            lastName: string;
        } | null;
    } & {
        tenantId: string;
        id: string;
        status: import(".prisma/client").$Enums.ComplaintStatus;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        description: string;
        category: string;
        priority: import(".prisma/client").$Enums.ComplaintPriority;
        raisedById: string;
        assignedToId: string | null;
        resolvedAt: Date | null;
        imageUrls: string[];
    })[];
    total: number;
    page: number;
    totalPages: number;
}>;
export declare const updateComplaintStatus: (complaintId: string, tenantId: string, data: {
    status: ComplaintStatus;
    assignedToId?: string;
    comment?: string;
}, updatedById: string) => Promise<{
    raisedBy: {
        id: string;
        firstName: string;
        lastName: string;
    };
} & {
    tenantId: string;
    id: string;
    status: import(".prisma/client").$Enums.ComplaintStatus;
    createdAt: Date;
    updatedAt: Date;
    title: string;
    description: string;
    category: string;
    priority: import(".prisma/client").$Enums.ComplaintPriority;
    raisedById: string;
    assignedToId: string | null;
    resolvedAt: Date | null;
    imageUrls: string[];
}>;
//# sourceMappingURL=complaints.service.d.ts.map