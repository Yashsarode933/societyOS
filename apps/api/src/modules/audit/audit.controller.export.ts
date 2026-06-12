import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import * as AuditService from './audit.service';

const toCsvRow = (obj: any, headers: string[]) => {
  return headers
    .map((h) => {
      const v = obj[h];
      if (v === null || v === undefined) return '';
      const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
      // escape quotes
      return '"' + s.replace(/"/g, '""') + '"';
    })
    .join(',');
};

export const exportAuditCsv = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters: any = {};
    if (req.query.action) filters.action = String(req.query.action);
    if (req.query.entity) filters.entity = String(req.query.entity);
    if (req.query.userId) filters.userId = String(req.query.userId);
    if (req.query.from) filters.from = new Date(String(req.query.from));
    if (req.query.to) filters.to = new Date(String(req.query.to));

    // SUPER_ADMIN may pass tenantId query param to export platform logs
    const requesterRole = req.user?.role;
    const tenantId = requesterRole === 'SUPER_ADMIN' ? (req.query.tenantId as string | undefined) : req.tenantId;

    // fetch large limit (cap to 5000 rows)
    const result = await AuditService.queryAuditLogs(tenantId, { page: 1, limit: 5000 }, filters);
    const rows = result.logs || [];

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="audit_logs_${new Date().toISOString().slice(0,10)}.csv"`);

    if (rows.length === 0) {
      res.send('');
      return;
    }

    const headers = Object.keys(rows[0]);
    const csv = [headers.join(','), ...rows.map((r: any) => toCsvRow(r, headers))].join('\n');
    res.send(csv);
  } catch (err) {
    next(err);
  }
};
