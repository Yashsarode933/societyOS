export type Brand<K, T> = K & { __brand: T };

export type ISODateString = string;

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiResponse<TData, TMeta = undefined> = {
  success: boolean;
  message: string;
  data: TData;
  meta?: TMeta;
};

export type PaginatedResponse<TItem> = ApiResponse<TItem[], PaginationMeta>;

export type UploadedByDto = {
  id: string;
  firstName: string;
  lastName: string;
};

export type DocumentDto = {
  id: string;
  name: string;
  description?: string | null;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  tenantId: string;
  uploadedById: string;
  uploadedBy?: UploadedByDto;
  category: string;
  isPublic: boolean;
  createdAt: ISODateString;
};

export type CreateDocumentDto = {
  name: string;
  description?: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  category?: string;
  isPublic?: boolean;
};

export type UpdateDocumentDto = {
  name?: string;
  description?: string;
  category?: string;
  isPublic?: boolean;
};

export type AnnouncementDto = {
  id: string;
  title: string;
  content: string;
  tenantId: string;
  authorName: string;
  isPinned: boolean;
  expiresAt?: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
};

export type CreateAnnouncementDto = {
  title: string;
  content: string;
  isPinned?: boolean;
  expiresAt?: ISODateString;
};

export type UpdateAnnouncementDto = Partial<CreateAnnouncementDto>;

export type AuditLogDto = {
  id: string;
  tenantId: string;
  userId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: ISODateString;
};
