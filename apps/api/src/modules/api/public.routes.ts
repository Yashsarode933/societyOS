import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { apiKeyAuth } from '../../middleware/apiKey.middleware';

const router = Router();

// Public API endpoints (authenticated via API key)
// Base path: /api/v1

router.get(
  '/announcements',
  apiKeyAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.tenantId) throw new Error('Tenant context missing');
      const { prisma } = await import('../../config/db');

      const announcements = await prisma.announcement.findMany({
        where: { tenantId: req.tenantId },
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          title: true,
          content: true,
          isPinned: true,
          expiresAt: true,
          createdAt: true,
        },
      });

      res.json({ data: announcements });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/complaints',
  apiKeyAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.tenantId) throw new Error('Tenant context missing');
      const { prisma } = await import('../../config/db');

      const complaints = await prisma.complaint.findMany({
        where: { tenantId: req.tenantId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          status: true,
          priority: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      res.json({ data: complaints });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/complaints',
  apiKeyAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.tenantId) throw new Error('Tenant context missing');
      if (!req.apiKeyId) throw new Error('API key context missing');
      const { prisma } = await import('../../config/db');

      const complaint = await prisma.complaint.create({
        data: {
          ...req.body,
          tenantId: req.tenantId,
          raisedById: req.apiKeyId,
        },
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          status: true,
          createdAt: true,
        },
      });

      res.status(201).json({ data: complaint });
    } catch (err) {
      next(err);
    }
  }
);

// Amenities endpoints
router.get(
  '/amenities',
  apiKeyAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.tenantId) throw new Error('Tenant context missing');
      const { prisma } = await import('../../config/db');

      const amenities = await prisma.amenity.findMany({
        where: { tenantId: req.tenantId, isActive: true },
        select: {
          id: true,
          name: true,
          description: true,
          capacity: true,
          openTime: true,
          closeTime: true,
          pricePerHour: true,
        },
      });

      res.json({ data: amenities });
    } catch (err) {
      next(err);
    }
  }
);

// Documents endpoints
router.get(
  '/documents',
  apiKeyAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.tenantId) throw new Error('Tenant context missing');
      const { prisma } = await import('../../config/db');

      const documents = await prisma.document.findMany({
        where: { tenantId: req.tenantId },
        select: {
          id: true,
          name: true,
          description: true,
          category: true,
          fileUrl: true,
          fileType: true,
          fileSize: true,
          createdAt: true,
        },
      });

      res.json({ data: documents });
    } catch (err) {
      next(err);
    }
  }
);

// Payments endpoints
router.get(
  '/payments',
  apiKeyAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.tenantId) throw new Error('Tenant context missing');
      if (!req.apiKeyId) throw new Error('API key context missing');
      const { prisma } = await import('../../config/db');

      const payments = await prisma.payment.findMany({
        where: { tenantId: req.tenantId, userId: req.apiKeyId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          amount: true,
          description: true,
          status: true,
          dueDate: true,
          paidAt: true,
          currency: true,
          month: true,
          year: true,
          createdAt: true,
        },
      });

      res.json({ data: payments });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
