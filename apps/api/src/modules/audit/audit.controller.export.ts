import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import * as AuditService from './audit.service';
import { recordAudit } from './auditLog.service';

const escapeCsv = (v: any) => {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return '"' + s.replace(/"/g, '""') + '"';
};

export const exportAuditCsv = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters: any = {};
    if (req.query.action) filters.action = String(req.query.action);
    if (req.query.entity) filters.entity = String(req.query.entity);
    if (req.query.userId) filters.userId = String(req.query.userId);
    if (req.query.from) filters.from = new Date(String(req.query.from));
    if (req.query.to) filters.to = new Date(String(req.query.to));

    // Validate tenantId usage: only SUPER_ADMIN may pass tenantId to export platform-wide logs
    const requesterRole = req.user?.role;
    const requestedTenantId = req.query.tenantId as string | undefined;
    if (requestedTenantId && requesterRole !== 'SUPER_ADMIN') {
      throw new AppError('Only super admin can specify tenantId for exports', 403);
    }

    // Require tenantId for exports initiated by SUPER_ADMIN to ensure audit entries have tenant context
    if (requesterRole === 'SUPER_ADMIN' && !requestedTenantId) {
      throw new AppError('tenantId is required for exports by super admin', 400);
    }

    const tenantId = requesterRole === 'SUPER_ADMIN' ? requestedTenantId : req.tenantId;

    // Stream CSV in pages to avoid buffering large payloads
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="audit_logs_${new Date().toISOString().slice(0,10)}.csv"`);

    const headers = ['id','tenantId','userId','action','entity','entityId','oldValue','newValue','ipAddress','userAgent','createdAt'];
    // write header
    if (!res.write(headers.join(',') + '\n')) {
      await new Promise((resolve) => res.once('drain', resolve));
    }

    const pageSize = 1000;
    let page = 1;
    let totalExported = 0;
    while (true) {
      const result = await AuditService.queryAuditLogs(tenantId, { page, limit: pageSize }, filters);
      const rows = result.logs || [];
      if (!rows.length) break;

      for (const r of rows) {
        const row = [
          escapeCsv(r.id),
          escapeCsv(r.tenantId),
          escapeCsv(r.userId),
          escapeCsv(r.action),
          escapeCsv(r.entity),
          escapeCsv(r.entityId),
          escapeCsv(r.oldValue),
          escapeCsv(r.newValue),
          escapeCsv(r.ipAddress),
          escapeCsv(r.userAgent),
          escapeCsv(r.createdAt),
        ].join(',') + '\n';

        if (!res.write(row)) {
          await new Promise((resolve) => res.once('drain', resolve));
        }
        totalExported += 1;
      }

      if (rows.length < pageSize) break;
      page += 1;
    }

    res.end();

    // Record audit event for the export
    try {
      await recordAudit({
        tenantId: tenantId as string,
        userId: req.user?.id || 'unknown',
        action: 'EXPORT',
        entity: 'AuditLog',
        entityId: null,
        newValue: { filters, exported: totalExported },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'] as string | undefined,
      } as any);
    } catch (e) {
      // swallow audit errors
    }
  } catch (err) {
    next(err);
  }
};
