import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import * as ComplaintsService from './complaints.service';
import { recordAudit } from '../audit/auditLog.service';

const escapeCsv = (v: any) => {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return '"' + s.replace(/"/g, '""') + '"';
};

export const exportComplaintsCsv = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);

    const filters: any = {};
    if (req.query.status) filters.status = req.query.status as string;
    if (req.query.category) filters.category = req.query.category as string;

    // Stream CSV
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="complaints_${new Date().toISOString().slice(0,10)}.csv"`);

    const headers = ['id', 'title', 'description', 'category', 'status', 'priority', 'raisedById', 'assignedToId', 'createdAt', 'updatedAt'];
    if (!res.write(headers.join(',') + '\n')) {
      await new Promise((resolve) => res.once('drain', resolve));
    }

    const pageSize = 1000;
    let page = 1;
    let totalExported = 0;

    while (true) {
      const result = await ComplaintsService.getComplaints(req.tenantId, {
        limit: pageSize,
        ...filters,
      });
      const complaints = result.complaints || [];

      if (!complaints.length) break;

      for (const c of complaints) {
        const row = [
          escapeCsv(c.id),
          escapeCsv(c.title),
          escapeCsv(c.description),
          escapeCsv(c.category),
          escapeCsv(c.status),
          escapeCsv(c.priority),
          escapeCsv(c.raisedById),
          escapeCsv(c.assignedToId),
          escapeCsv(c.createdAt),
          escapeCsv(c.updatedAt),
        ].join(',') + '\n';

        if (!res.write(row)) {
          await new Promise((resolve) => res.once('drain', resolve));
        }
        totalExported += 1;
      }

      if (complaints.length < pageSize) break;
      page += 1;
    }

    res.end();

    // Record audit
    await recordAudit({
      tenantId: req.tenantId,
      userId: req.user?.id || 'unknown',
      action: 'EXPORT',
      entity: 'Complaint',
      entityId: null,
      newValue: { filters, exported: totalExported },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] as string | undefined,
    } as any);
  } catch (err) {
    next(err);
  }
};