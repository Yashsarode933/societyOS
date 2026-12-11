import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { createNotification } from '../notifications/notification.service';

export const createPaymentPlan = async (
  tenantId: string,
  data: {
    title: string;
    description?: string;
    totalAmount: number;
    totalInstallments: number;
    dueDate?: Date;
  },
  userId: string
) => {
  const installmentAmount = data.totalAmount / data.totalInstallments;

  const plan = await prisma.paymentPlan.create({
    data: {
      title: data.title,
      description: data.description,
      totalAmount: data.totalAmount,
      installmentAmount,
      totalInstallments: data.totalInstallments,
      dueDate: data.dueDate,
      userId,
      tenantId,
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CREATE',
    entity: 'PaymentPlan',
    entityId: plan.id,
    newValue: { title: plan.title, totalAmount: plan.totalAmount },
  });

  // Notify manager about new payment plan request
  const managers = await prisma.user.findMany({
    where: { tenantId, role: { in: ['MANAGER', 'ADMIN'] } },
    select: { id: true },
  });
  await Promise.all(
    managers.map((m) =>
      createNotification({
        userId: m.id,
        tenantId,
        type: 'PAYMENT_DUE',
        title: 'Payment plan request',
        message: `New payment plan request: ${plan.title}`,
        metadata: { planId: plan.id },
      })
    )
  );

  return plan;
};

export const getPaymentPlans = async (
  tenantId: string,
  userId: string,
  filters: {
    status?: string;
    page?: number;
    limit?: number;
  }
) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const where: any = { tenantId };
  if (filters.status) where.status = filters.status;

  const [plans, total] = await Promise.all([
    prisma.paymentPlan.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.paymentPlan.count({ where }),
  ]);

  return { plans, total, page, totalPages: Math.ceil(total / limit) };
};

export const getPaymentPlanById = async (
  id: string,
  tenantId: string,
  userId: string
) => {
  const plan = await prisma.paymentPlan.findFirst({
    where: { id, tenantId },
  });

  if (!plan) throw new AppError('Payment plan not found', 404);

  return plan;
};

export const approvePaymentPlan = async (
  id: string,
  tenantId: string,
  userId: string
) => {
  const plan = await prisma.paymentPlan.findFirst({
    where: { id, tenantId },
  });

  if (!plan) throw new AppError('Payment plan not found', 404);
  if (plan.status !== 'PENDING') throw new AppError('Plan is not pending', 400);

  const updated = await prisma.paymentPlan.update({
    where: { id },
    data: { status: 'ACTIVE' },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'APPROVE',
    entity: 'PaymentPlan',
    entityId: id,
    oldValue: { status: plan.status },
    newValue: { status: 'ACTIVE' },
  });

  // Notify user
  await createNotification({
    userId: plan.userId,
    tenantId,
    type: 'PAYMENT_DUE',
    title: 'Payment plan approved',
    message: `Your payment plan "${plan.title}" has been approved`,
    metadata: { planId: plan.id },
  });

  return updated;
};

export const payInstallment = async (
  planId: string,
  tenantId: string,
  userId: string
) => {
  const plan = await prisma.paymentPlan.findFirst({
    where: { id: planId, tenantId, userId },
  });

  if (!plan) throw new AppError('Payment plan not found', 404);
  if (plan.status !== 'ACTIVE') throw new AppError('Plan is not active', 400);
  if (plan.paidInstallments >= plan.totalInstallments)
    throw new AppError('All installments paid', 400);

  const updated = await prisma.paymentPlan.update({
    where: { id: planId },
    data: {
      paidInstallments: { increment: 1 },
      status:
        plan.paidInstallments + 1 >= plan.totalInstallments
          ? 'COMPLETED'
          : 'ACTIVE',
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'PAY',
    entity: 'PaymentPlan',
    entityId: planId,
    newValue: { paidInstallments: updated.paidInstallments },
  });

  return updated;
};

export const cancelPaymentPlan = async (
  id: string,
  tenantId: string,
  userId: string
) => {
  const plan = await prisma.paymentPlan.findFirst({
    where: { id, tenantId },
  });

  if (!plan) throw new AppError('Payment plan not found', 404);
  if (plan.status === 'COMPLETED') throw new AppError('Plan already completed', 400);

  const updated = await prisma.paymentPlan.update({
    where: { id },
    data: { status: 'CANCELLED' },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'CANCEL',
    entity: 'PaymentPlan',
    entityId: id,
    oldValue: { status: plan.status },
    newValue: { status: 'CANCELLED' },
  });

  return updated;
};