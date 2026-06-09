import { prisma } from '../../config/db';
import redis from '../../config/redis';
import { AppError } from '../../middleware/errorHandler';

export const createSociety = async (data: {
  name: string;
  slug: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  email?: string;
}) => {
  const existing = await prisma.tenant.findUnique({ where: { slug: data.slug } });
  if (existing) throw new AppError('Society slug already taken', 409);
  return prisma.tenant.create({ data });
};

export const getSocietyBySlug = async (slug: string) => {
  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      address: true,
      city: true,
      state: true,
      phone: true,
      email: true,
      logoUrl: true,
      plan: true,
      status: true,
      _count: { select: { users: true, complaints: true } },
    },
  });
  if (!tenant) throw new AppError('Society not found', 404);
  return tenant;
};

export const getAllSocieties = async (page = 1, limit = 20) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));
  const skip = (safePage - 1) * safeLimit;

  const [tenants, total] = await Promise.all([
    prisma.tenant.findMany({
      skip,
      take: safeLimit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        status: true,
        plan: true,
        createdAt: true,
        _count: { select: { users: true } },
      },
    }),
    prisma.tenant.count(),
  ]);
  return { tenants, total, page: safePage, totalPages: Math.ceil(total / safeLimit) };
};

export const updateSociety = async (
  tenantId: string,
  data: Partial<{
    name: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
    email: string;
    logoUrl: string;
  }>
) => {
  await redis.del(`tenant:${tenantId}`);
  return prisma.tenant.update({ where: { id: tenantId }, data });
};

export const getTenantMembers = async (tenantId: string) => {
  return prisma.user.findMany({
    where: { tenantId, isActive: true },
    orderBy: [{ role: 'asc' }, { firstName: 'asc' }],
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      phone: true,
      flatNumber: true,
      block: true,
      floor: true,
      isEmailVerified: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
};

export const getSocietyStats = async (tenantId: string) => {
  const [totalMembers, openComplaints, pendingPayments, upcomingBookings] =
    await Promise.all([
      prisma.user.count({ where: { tenantId, isActive: true } }),
      prisma.complaint.count({
        where: { tenantId, status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
      prisma.payment.count({ where: { tenantId, status: 'PENDING' } }),
      prisma.booking.count({
        where: { tenantId, status: 'CONFIRMED', date: { gte: new Date() } },
      }),
    ]);

  return { totalMembers, openComplaints, pendingPayments, upcomingBookings };
};

