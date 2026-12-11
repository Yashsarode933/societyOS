import { Role, SubscriptionPlan, Currency } from '@prisma/client';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import { sendPaymentReceiptEmail, sendPaymentReminderEmail } from '../notifications/email.templates';
import { triggerWebhooks } from '../webhooks/webhook.service';
import { RAZORPAY_CURRENCY_MAP, toRazorpayAmount } from '../../utils/currency';

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

export const PLAN_MEMBER_LIMITS: Record<SubscriptionPlan, number> = {
  FREE: 50,
  BASIC: 150,
  PRO: 500,
  ENTERPRISE: 5000,
};

const addOneMonth = (date: Date) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
};

export const listTenantSubscriptions = async () => {
  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      plan: true,
      maxMembers: true,
      planExpiresAt: true,
      razorpaySubId: true,
      _count: { select: { users: true } },
      subscriptions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          plan: true,
          status: true,
          currentPeriodStart: true,
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
          razorpaySubId: true,
        },
      },
    },
  });

  return tenants.map((tenant) => ({
    ...tenant,
    activeMembers: tenant._count.users,
    subscription: tenant.subscriptions[0] || null,
  }));
};

export const updateTenantSubscription = async (
  tenantId: string,
  data: {
    plan: SubscriptionPlan;
    maxMembers?: number;
    cancelAtPeriodEnd?: boolean;
  },
  actorId: string
) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, plan: true, maxMembers: true, status: true },
  });
  if (!tenant) throw new AppError('Tenant not found', 404);

  const activeMembers = await prisma.user.count({
    where: { tenantId, isActive: true },
  });
  const memberLimit = data.maxMembers ?? PLAN_MEMBER_LIMITS[data.plan];
  if (memberLimit < activeMembers) {
    throw new AppError(
      `Plan limit ${memberLimit} is below current active members (${activeMembers})`,
      400
    );
  }

  const now = new Date();
  const periodEnd = addOneMonth(now);
  const subscriptionStatus = data.plan === 'FREE' ? 'TRIALING' : 'ACTIVE';

  const result = await prisma.$transaction(async (tx) => {
    const updatedTenant = await tx.tenant.update({
      where: { id: tenantId },
      data: {
        plan: data.plan,
        maxMembers: memberLimit,
        planExpiresAt: periodEnd,
        status: tenant.status === 'CANCELLED' ? 'ACTIVE' : tenant.status,
      },
    });

    await tx.subscription.updateMany({
      where: {
        tenantId,
        status: { in: ['ACTIVE', 'TRIALING'] },
      },
      data: { status: 'SUPERSEDED' },
    });

    const subscription = await tx.subscription.create({
      data: {
        tenantId,
        plan: data.plan,
        status: subscriptionStatus,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: Boolean(data.cancelAtPeriodEnd),
      },
    });

    return { tenant: updatedTenant, subscription };
  });

  await recordAudit({
    tenantId,
    userId: actorId,
    action: 'UPDATE_SUBSCRIPTION',
    entity: 'Subscription',
    entityId: result.subscription.id,
    oldValue: { plan: tenant.plan, maxMembers: tenant.maxMembers },
    newValue: {
      plan: result.tenant.plan,
      maxMembers: result.tenant.maxMembers,
      subscriptionId: result.subscription.id,
    },
  });

  return {
    ...result.tenant,
    activeMembers,
    subscription: result.subscription,
  };
};

export const generateMonthlyDues = async (
  tenantId: string,
  month: number,
  year: number,
  amount: number,
  actorId: string
) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { currency: true },
  });

  const residents = await prisma.user.findMany({
    where: { tenantId, role: Role.RESIDENT, isActive: true },
    select: { id: true, email: true, firstName: true },
  });

  const dueDate = new Date(year, month - 1, 10);
  const currency = tenant?.currency || 'INR';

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
          currency,
        },
      })
    )
  );

  // Send asynchronous emails to residents notifying them of newly generated dues
  for (const r of residents) {
    sendPaymentReminderEmail(
      r.email,
      r.firstName,
      amount,
      dueDate.toLocaleDateString('en-IN'),
      tenantId
    ).catch(() => {});
  }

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
    include: { tenant: { select: { currency: true } } },
  });
  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status === 'PAID') throw new AppError('Payment already completed', 409);
  if (!razorpay) throw new AppError('Razorpay is not configured', 500);

  // Razorpay receipt max length is 40 chars.
  // Keep full ids in notes; use a short, deterministic receipt.
  const receipt = `payment_${payment.id.replace(/-/g, '').slice(0, 30)}`;

  const currency = payment.tenant?.currency || 'INR';
  const razorpayCurrency = RAZORPAY_CURRENCY_MAP[currency as Currency] || 'INR';

  let order: { id: string; amount: number; currency: string };
  try {
    order = (await razorpay.orders.create({
      amount: toRazorpayAmount(payment.amount, currency as Currency),
      currency: razorpayCurrency,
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
    data: { razorpayOrderId: order.id, currency },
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
    include: {
      user: { select: { id: true, email: true, firstName: true, lastName: true, flatNumber: true, block: true } },
      tenant: { select: { name: true, address: true, city: true, pincode: true } },
    },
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
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, flatNumber: true, block: true } },
        tenant: { select: { id: true, name: true, slug: true, address: true, city: true, state: true, pincode: true, phone: true, email: true, logoUrl: true } },
      },
    });
    return result;
  });

  // Dispatch digital invoice receipt real-time to resident via Resend
  sendPaymentReceiptEmail(updated).catch(() => {});

  // Trigger webhooks
  triggerWebhooks(tenantId, 'PAYMENT_COMPLETED', {
    paymentId: updated.id,
    amount: updated.amount,
    description: updated.description,
    paidAt: updated.paidAt,
    user: {
      id: updated.user.id,
      name: `${updated.user.firstName} ${updated.user.lastName}`,
      email: updated.user.email,
    },
  }).catch(() => {});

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

// Plan pricing in INR for customer billing portal
const PLAN_PRICES_INR: Record<SubscriptionPlan, number> = {
  FREE: 0,
  BASIC: 1999,
  PRO: 4999,
  ENTERPRISE: 9999,
};

// Customer-facing subscription management
export const createSubscriptionCheckoutSession = async (
  tenantId: string,
  plan: SubscriptionPlan,
  userId: string
) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, razorpaySubId: true, currency: true },
  });

  if (!tenant) throw new AppError('Tenant not found', 404);
  if (!razorpay) throw new AppError('Razorpay is not configured', 500);

  const planPrice = PLAN_PRICES_INR[plan];
  if (planPrice <= 0) throw new AppError('Invalid plan for checkout', 400);

  const currency = tenant.currency || 'INR';

  // If tenant already has an active subscription, allow update
  if (tenant.razorpaySubId) {
    // Create a new subscription order for plan change
    const order = await razorpay.orders.create({
      amount: toRazorpayAmount(planPrice, currency as Currency),
      currency: RAZORPAY_CURRENCY_MAP[currency as Currency] || 'INR',
      receipt: `sub_${tenantId}_${Date.now().toString().slice(-20)}`,
      notes: {
        tenantId,
        userId,
        plan,
        type: 'subscription_checkout',
      },
    });

    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      plan,
      tenantId,
    };
  }

  // Create new subscription for first-time subscribers
  const order = await razorpay.orders.create({
    amount: toRazorpayAmount(planPrice, currency as Currency),
    currency: RAZORPAY_CURRENCY_MAP[currency as Currency] || 'INR',
    receipt: `sub_${tenantId}_${Date.now().toString().slice(-20)}`,
    notes: {
      tenantId,
      userId,
      plan,
      type: 'subscription_checkout',
    },
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    plan,
    tenantId,
  };
};

// Verify subscription checkout payment and activate subscription
export const verifySubscriptionPayment = async (
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  tenantId: string,
  userId: string
) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new AppError('Razorpay is not configured', 500);
  if (!razorpay) throw new AppError('Razorpay is not configured', 500);

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expectedSignature !== signature) {
    throw new AppError('Invalid payment signature', 400);
  }

  // Get the order to find plan and tenant info
  const order = await razorpay.orders.fetch(razorpayOrderId);
  const plan = order.notes?.plan as SubscriptionPlan;
  if (!plan) throw new AppError('Invalid checkout session', 400);

  const now = new Date();
  const periodEnd = addOneMonth(now);

  // Update tenant subscription
  const result = await prisma.$transaction(async (tx) => {
    const updatedTenant = await tx.tenant.update({
      where: { id: tenantId },
      data: {
        plan,
        maxMembers: PLAN_MEMBER_LIMITS[plan],
        planExpiresAt: periodEnd,
        status: 'ACTIVE',
      },
    });

    // Update any existing active subscription
    await tx.subscription.updateMany({
      where: {
        tenantId,
        status: { in: ['ACTIVE', 'TRIALING'] },
      },
      data: { status: 'SUPERSEDED' },
    });

    const subscription = await tx.subscription.create({
      data: {
        tenantId,
        plan,
        status: 'ACTIVE',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
    });

    return { tenant: updatedTenant, subscription };
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'SUBSCRIPTION_CHECKOUT',
    entity: 'Subscription',
    entityId: result.subscription.id,
    newValue: { plan, razorpayPaymentId },
  });

  return {
    ...result.tenant,
    subscription: result.subscription,
  };
};

// Razorpay subscription plans (mapping to Razorpay plan IDs)
// These would be created in Razorpay dashboard and mapped here
const RAZORPAY_PLAN_IDS: Record<SubscriptionPlan, string | null> = {
  FREE: null,
  BASIC: process.env.RAZORPAY_BASIC_PLAN_ID || null,
  PRO: process.env.RAZORPAY_PRO_PLAN_ID || null,
  ENTERPRISE: process.env.RAZORPAY_ENTERPRISE_PLAN_ID || null,
};

// Create Razorpay subscription for automatic recurring payments
export const createRazorpaySubscription = async (
  tenantId: string,
  plan: SubscriptionPlan,
  userId: string
) => {
  if (!razorpay) throw new AppError('Razorpay is not configured', 500);

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, name: true, email: true, razorpaySubId: true },
  });

  if (!tenant) throw new AppError('Tenant not found', 404);

  const razorpayPlanId = RAZORPAY_PLAN_IDS[plan];
  if (!razorpayPlanId) {
    throw new AppError(`Razorpay plan not configured for ${plan} plan`, 500);
  }

  // Create Razorpay customer if not exists
  let razorpayCustomerId = tenant.razorpaySubId;
  if (!razorpayCustomerId) {
    const customer = await razorpay.customers.create({
      name: tenant.name,
      email: tenant.email || undefined,
      notes: {
        tenantId,
      },
    } as unknown as { name: string; email?: string; notes: Record<string, string> });
    razorpayCustomerId = (customer as unknown as { id: string }).id;
  }

  // Create subscription
  const subscription = await razorpay.subscriptions.create({
    plan_id: razorpayPlanId,
    customer_id: razorpayCustomerId,
    total_count: 12, // 12 months auto-renewal
    notes: {
      tenantId,
      userId,
      plan: plan.toString(),
    },
  } as unknown as { plan_id: string; customer_id: string; total_count: number; notes: Record<string, string> });

  // Update tenant with Razorpay subscription ID
  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      razorpaySubId: subscription.id,
    },
  });

  // Create subscription record
  const now = new Date();
  const periodEnd = addOneMonth(now);

  await prisma.subscription.create({
    data: {
      tenantId,
      plan,
      status: 'ACTIVE',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      razorpaySubId: subscription.id,
    },
  });

  return {
    subscriptionId: subscription.id,
    shortUrl: (subscription as unknown as { short_url?: string }).short_url,
  };
};

// Cancel Razorpay subscription
export const cancelRazorpaySubscription = async (tenantId: string, userId: string) => {
  if (!razorpay) throw new AppError('Razorpay is not configured', 500);

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, razorpaySubId: true, plan: true },
  });

  if (!tenant) throw new AppError('Tenant not found', 404);
  if (!tenant.razorpaySubId) throw new AppError('No active subscription', 400);

  // Cancel subscription at period end (soft cancel)
  await razorpay.subscriptions.cancel(tenant.razorpaySubId, {
    cancel_at_cycle_end: true,
  } as unknown as boolean);

  // Update subscription record
  await prisma.subscription.updateMany({
    where: {
      tenantId,
      status: 'ACTIVE',
    },
    data: {
      status: 'CANCELLED',
      cancelAtPeriodEnd: true,
    },
  });

  await recordAudit({
    tenantId,
    userId,
    action: 'SUBSCRIPTION_CANCEL_REQUEST',
    entity: 'Subscription',
    newValue: { cancelAtPeriodEnd: true },
  });

  return { success: true };
};
