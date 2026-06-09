import { Role } from '@prisma/client';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

export const generateMonthlyDues = async (
  tenantId: string,
  month: number,
  year: number,
  amount: number,
  actorId: string
) => {
  const residents = await prisma.user.findMany({
    where: { tenantId, role: Role.RESIDENT, isActive: true },
    select: { id: true },
  });

  const dueDate = new Date(year, month - 1, 10);
  const result = await prisma.$transaction(
    residents.map((r) =>
      prisma.payment.create({
        data: {
          tenantId,
          userId: r.id,
          amount,
          description: `Maintenance due for ${month}/${year}`,
          dueDate,
          month,
          year,
        },
      })
    )
  );

  await recordAudit({
    tenantId,
    userId: actorId,
    action: 'GENERATE_DUES',
    entity: 'Payment',
    newValue: { month, year, amount, count: result.length },
  });

  return { created: result.length };
};

export const createRazorpayOrder = async (
  paymentId: string,
  tenantId: string,
  userId: string
) => {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, tenantId, userId },
  });
  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status === 'PAID') throw new AppError('Payment already completed', 409);
  if (!razorpay) throw new AppError('Razorpay is not configured', 500);

  // Razorpay receipt max length is 40 chars.
  // Keep full ids in notes; use a short, deterministic receipt.
  const receipt = `payment_${payment.id.replace(/-/g, '').slice(0, 30)}`;

  let order: { id: string; amount: number; currency: string };
  try {
    order = (await razorpay.orders.create({
      amount: Math.round(payment.amount * 100),
      currency: 'INR',
      receipt,
      notes: { paymentId: payment.id, tenantId, userId },
    })) as unknown as { id: string; amount: number; currency: string };
  } catch (err: unknown) {
    const e = err as {
      message?: string;
      error?: { description?: string; code?: string; reason?: string };
    };
    const details =
      e?.error?.description ||
      e?.error?.reason ||
      e?.message ||
      'Failed to create Razorpay order';
    throw new AppError(`Razorpay order creation failed: ${details}`, 500);
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: { razorpayOrderId: order.id },
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    paymentId: payment.id,
  };
};

export const verifyPayment = async (
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  tenantId: string,
  userId: string
) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new AppError('Razorpay is not configured', 500);

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expectedSignature !== signature) {
    throw new AppError('Invalid payment signature', 400);
  }

  const payment = await prisma.payment.findFirst({
    where: { razorpayOrderId, tenantId, userId },
  });
  if (!payment) throw new AppError('Payment record not found', 404);

  // Idempotency: skip if already paid
  if (payment.status === 'PAID') return payment;

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        razorpayPaymentId,
      },
    });
    return result;
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'PAYMENT_VERIFIED',
    entity: 'Payment',
    entityId: payment.id,
    oldValue: { status: payment.status },
    newValue: { status: 'PAID', razorpayPaymentId },
  });

  return updated;
};

export const getPaymentHistory = async (tenantId: string, userId: string, role: Role) => {
  const where =
    role === Role.RESIDENT
      ? { tenantId, userId }
      : { tenantId };

  return prisma.payment.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { firstName: true, lastName: true, email: true, flatNumber: true } },
    },
  });
};

export const getRevenueStats = async (tenantId: string) => {
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return { month: d.getMonth() + 1, year: d.getFullYear() };
  }).reverse();

  const rows = await Promise.all(
    months.map(async ({ month, year }) => {
      const result = await prisma.payment.aggregate({
        where: { tenantId, month, year, status: 'PAID' },
        _sum: { amount: true },
        _count: true,
      });
      return {
        month,
        year,
        revenue: result._sum.amount || 0,
        count: result._count,
      };
    })
  );

  return rows;
};

