import crypto from 'crypto';
import { Request, Response } from 'express';
import { prisma } from '../../config/db';
import logger from '../../config/logger';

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
      payment?: { entity: { order_id: string; id: string } };
      subscription?: { entity: { id: string } };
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
      case 'subscription.activated':
        if (payload.subscription?.entity.id) {
          await prisma.tenant.updateMany({
            where: { razorpaySubId: payload.subscription.entity.id },
            data: { status: 'ACTIVE', plan: 'PRO' },
          });
        }
        break;
      case 'subscription.cancelled':
        if (payload.subscription?.entity.id) {
          await prisma.tenant.updateMany({
            where: { razorpaySubId: payload.subscription.entity.id },
            data: { status: 'CANCELLED' },
          });
        }
        break;
      default:
        break;
    }

    return res.json({ received: true });
  } catch (err) {
    logger.error('Webhook processing error:', err);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
};

