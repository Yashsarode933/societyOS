export declare const createDocument: (data: {
    name: string;
    description?: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    tenantId: string;
    uploadedById: string;
    category?: string;
    isPublic?: boolean;
}) => Promise<{
    tenantId: string;
    id: string;
    name: string;
    createdAt: Date;
    description: string | null;
    category: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    uploadedById: string;
    isPublic: boolean;
}>;
export declare const getDocuments: (tenantId: string, filters: {
    category?: string;
    page?: number;
    limit?: number;
}, requester?: {
    id?: string;
    role?: string;
}) => Promise<{
    documents: ({
        uploadedBy: {
            id: string;
            firstName: string;
            lastName: string;
        };
    } & {
        tenantId: string;
        id: string;
        name: string;
        createdAt: Date;
        description: string | null;
        category: string;
        fileUrl: string;
        fileType: string;
        fileSize: number;
        uploadedById: string;
        isPublic: boolean;
    })[];
    total: number;
    page: number;
    totalPages: number;
}>;
export declare const getDocumentById: (id: string, tenantId: string) => Promise<{
    tenantId: string;
    id: string;
    name: string;
    createdAt: Date;
    description: string | null;
    category: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    uploadedById: string;
    isPublic: boolean;
}>;
export declare const updateDocument: (id: string, tenantId: string, data: {
    name?: string;
    description?: string;
    category?: string;
    isPublic?: boolean;
}, updatedById: string) => Promise<{
    tenantId: string;
    id: string;
    name: string;
    createdAt: Date;
    description: string | null;
    category: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    uploadedById: string;
    isPublic: boolean;
}>;
export declare const deleteDocument: (id: string, tenantId: string, deletedById: string) => Promise<boolean>;
//# sourceMappingURL=documents.service.d.ts.map