import crypto from 'crypto';
import { Request, Response } from 'express';
import { prisma } from '../../config/db';
import logger from '../../config/logger';

const addOneMonth = (date: Date) => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
};

export const handleRazorpayWebhook = async (req: Request, res: Response) => {
  const signature = req.headers['x-razorpay-signature'] as string;
  const body = JSON.stringify(req.body);
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    return res.status(500).json({ error: 'Webhook secret not configured' });
  }

  const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

  if (signature !== expectedSignature) {
    logger.warn('Invalid Razorpay webhook signature');
    return res.status(400).json({ error: 'Invalid signature' });
  }

  const { event, payload } = req.body as {
    event: string;
    payload: {
      payment?: { entity: { order_id: string; id: string; amount: number } };
      subscription?: {
        entity: {
          id: string;
          status: string;
          current_start: number;
          current_end: number;
          plan_id: string;
        };
      };
      order?: { entity: { id: string; notes: Record<string, unknown> } };
    };
  };

  try {
    switch (event) {
      case 'payment.captured':
        if (payload.payment?.entity.order_id) {
          // Idempotency: only update records that are not yet PAID
          await prisma.payment.updateMany({
            where: {
              razorpayOrderId: payload.payment.entity.order_id,
              status: { not: 'PAID' },
            },
            data: {
              status: 'PAID',
              paidAt: new Date(),
              razorpayPaymentId: payload.payment.entity.id,
            },
          });
        }
        break;

      case 'order.paid':
        // Handle subscription checkout order completion
        if (payload.order?.entity?.notes?.tenantId) {
          const tenantId = payload.order.entity.notes.tenantId as string;
          const plan = payload.order.entity.notes.plan as string;
          const now = new Date();

          await prisma.$transaction(async (tx) => {
            await tx.tenant.update({
              where: { id: tenantId },
              data: {
                plan: plan as 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE',
                maxMembers: 50 * (plan === 'BASIC' ? 3 : plan === 'PRO' ? 10 : 100),
                status: 'ACTIVE',
              },
            });

            await tx.subscription.updateMany({
              where: {
                tenantId,
                status: { in: ['ACTIVE', 'TRIALING'] },
              },
              data: { status: 'SUPERSEDED' },
            });

            await tx.subscription.create({
              data: {
                tenantId,
                plan: plan as 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE',
                status: 'ACTIVE',
                currentPeriodStart: now,
                currentPeriodEnd: addOneMonth(now),
              },
            });
          });
        }
        break;

      case 'subscription.activated':
      case 'subscription.updated':
        if (payload.subscription?.entity?.id) {
          const subId = payload.subscription.entity.id;
          const tenant = await prisma.tenant.findFirst({
            where: { razorpaySubId: subId },
            include: { subscriptions: {
              orderBy: { createdAt: 'desc' },
              take: 1,
            } },
          });

          if (tenant) {
            await prisma.$transaction(async (tx) => {
              await tx.tenant.update({
                where: { id: tenant.id },
                data: { status: 'ACTIVE' },
              });

              if (payload.subscription?.entity?.current_end) {
                await tx.subscription.updateMany({
                  where: {
                    tenantId: tenant.id,
                    status: 'ACTIVE',
                  },
                  data: {
                    currentPeriodEnd: new Date(payload.subscription.entity.current_end * 1000),
                  },
                });
              }
            });
          }
        }
        break;

      case 'subscription.cancelled':
        if (payload.subscription?.entity?.id) {
          const subId = payload.subscription.entity.id;
          await prisma.$transaction(async (tx) => {
            await tx.subscription.updateMany({
              where: { razorpaySubId: subId, status: 'ACTIVE' },
              data: { status: 'CANCELLED' },
            });

            // Update tenant status only if no other active subscription
            const tenant = await tx.tenant.findFirst({
              where: { razorpaySubId: subId },
              include: { _count: { select: { subscriptions: true, users: true } } },
            });

            if (tenant) {
              const hasActiveSub = await tx.subscription.findFirst({
                where: { tenantId: tenant.id, status: 'ACTIVE' },
              });
              if (!hasActiveSub) {
                await tx.tenant.update({
                  where: { id: tenant.id },
                  data: { status: 'CANCELLED' },
                });
              }
            }
          });
        }
        break;

      case 'subscription.charged':
        // Handle recurring payment charges
        if (payload.subscription?.entity?.id && payload.subscription?.entity?.current_end) {
          const subId = payload.subscription.entity.id;
          const periodEnd = new Date(payload.subscription.entity.current_end * 1000);

          const tenant = await prisma.tenant.findFirst({
            where: { razorpaySubId: subId },
            select: { id: true },
          });

          if (tenant) {
            // Extend subscription period for renewed subscription
            await prisma.subscription.updateMany({
              where: { tenantId: tenant.id, status: 'ACTIVE' },
              data: {
                currentPeriodEnd: addOneMonth(periodEnd),
              },
            });
          }
        }
        break;

      default:
        logger.info(`Unhandled Razorpay webhook: ${event}`);
    }

    return res.json({ received: true });
  } catch (err) {
    logger.error('Webhook processing error:', err);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
};
