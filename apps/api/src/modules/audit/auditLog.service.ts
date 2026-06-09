import { prisma } from '../../config/db';

interface AuditParams {
  tenantId: string;
  userId: string;
  action: string;
  entity: string;
  entityId?: string;
  oldValue?: object;
  newValue?: object;
  ipAddress?: string;
  userAgent?: string;
}

export const recordAudit = async (params: AuditParams): Promise<void> => {
  try {
    await prisma.auditLog.create({ data: params });
  } catch {
    // Audit failures must never crash the main flow
  }
};
