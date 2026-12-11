import crypto from 'crypto';
import axios from 'axios';
import { prisma } from '../../config/db';
import { WebhookEvent } from '@prisma/client';
import logger from '../../config/logger';

const WEBHOOK_RETRY_ATTEMPTS = 3;
const WEBHOOK_TIMEOUT = 10000; // 10 seconds

// Generate a secure webhook secret
export const generateWebhookSecret = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Generate HMAC signature for webhook verification
export const generateSignature = (payload: string, secret: string) => {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
};

// Get all webhooks for a tenant
export const getWebhooks = async (tenantId: string) => {
  return prisma.webhook.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      url: true,
      events: true,
      isActive: true,
      lastDelivery: true,
      failureCount: true,
      createdAt: true,
    },
  });
};

// Get webhook by ID
export const getWebhookById = async (id: string, tenantId: string) => {
  return prisma.webhook.findFirst({
    where: { id, tenantId },
  });
};

// Create a new webhook
export const createWebhook = async (data: {
  tenantId: string;
  url: string;
  events: WebhookEvent[];
}) => {
  return prisma.webhook.create({
    data: {
      tenantId: data.tenantId,
      url: data.url,
      events: data.events,
      secret: generateWebhookSecret(),
    },
    select: {
      id: true,
      url: true,
      events: true,
      isActive: true,
      createdAt: true,
    },
  });
};

// Update an existing webhook
export const updateWebhook = async (id: string, tenantId: string, data: {
  url?: string;
  events?: WebhookEvent[];
  isActive?: boolean;
}) => {
  return prisma.webhook.update({
    where: { id, tenantId },
    data,
    select: {
      id: true,
      url: true,
      events: true,
      isActive: true,
      updatedAt: true,
    },
  });
};

// Delete a webhook
export const deleteWebhook = async (id: string, tenantId: string) => {
  return prisma.webhook.deleteMany({
    where: { id, tenantId },
  });
};

// Deliver webhook to a specific endpoint
export const deliverWebhook = async (
  webhookId: string,
  event: WebhookEvent,
  payload: Record<string, unknown>
) => {
  const webhook = await prisma.webhook.findUnique({
    where: { id: webhookId },
    include: { tenant: { select: { slug: true } } },
  });

  if (!webhook || !webhook.isActive) {
    return;
  }

  const payloadString = JSON.stringify(payload);
  const signature = generateSignature(payloadString, webhook.secret);

  for (let attempt = 1; attempt <= WEBHOOK_RETRY_ATTEMPTS; attempt++) {
    try {
      const response = await axios.post(webhook.url, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-SocietyOS-Event': event,
          'X-SocietyOS-Signature': `sha256=${signature}`,
          'X-SocietyOS-Tenant': webhook.tenant.slug,
        },
        timeout: WEBHOOK_TIMEOUT,
      });

      // Log successful delivery
      await prisma.webhookDelivery.create({
        data: {
          webhookId,
          event,
          payload: payload as any,
          statusCode: response.status,
          response: typeof response.data === 'string' ? response.data.slice(0, 1000) : JSON.stringify(response.data).slice(0, 1000),
          success: true,
        },
      });

      await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          lastDelivery: new Date(),
          failureCount: 0,
        },
      });

      logger.info('Webhook delivered successfully', { webhookId, event, attempt });
      return;
    } catch (err) {
      const e = err as { message?: string; response?: { status: number } };

      // Log failed delivery
      await prisma.webhookDelivery.create({
        data: {
          webhookId,
          event,
          payload: payload as any,
          statusCode: e.response?.status,
          response: e.message?.slice(0, 1000),
          success: false,
          error: e.message,
        },
      });

      logger.error('Webhook delivery failed', { webhookId, event, attempt, error: e.message });

      if (attempt < WEBHOOK_RETRY_ATTEMPTS) {
        // Wait before retry (exponential backoff)
        await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  // Update failure count after all retries exhausted
  await prisma.webhook.update({
    where: { id: webhookId },
    data: {
      failureCount: { increment: 1 },
    },
  });

  logger.error('Webhook delivery failed after all retries', { webhookId, event });
};

// Get webhook deliveries for a tenant
export const getWebhookDeliveries = async (tenantId: string, options?: {
  webhookId?: string;
  event?: WebhookEvent;
  success?: boolean;
  limit?: number;
  page?: number;
}) => {
  const limit = options?.limit ?? 20;
  const page = options?.page ?? 1;
  const skip = (page - 1) * limit;

  const where: {
    webhook: { tenantId: string; id?: string };
    event?: WebhookEvent;
    success?: boolean;
  } = {
    webhook: { tenantId },
  };

  if (options?.webhookId) where.webhook.id = options.webhookId;
  if (options?.event) where.event = options.event;
  if (typeof options?.success === 'boolean') where.success = options.success;

  const [deliveries, total] = await Promise.all([
    prisma.webhookDelivery.findMany({
      where,
      skip,
      take: limit,
      orderBy: { deliveredAt: 'desc' },
      select: {
        id: true,
        event: true,
        statusCode: true,
        success: true,
        error: true,
        deliveredAt: true,
        webhook: { select: { id: true, url: true } },
      },
    }),
    prisma.webhookDelivery.count({ where }),
  ]);

  return {
    deliveries,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

// Trigger webhooks for an event
export const triggerWebhooks = async (
  tenantId: string,
  event: WebhookEvent,
  payload: Record<string, unknown>
) => {
  const webhooks = await prisma.webhook.findMany({
    where: {
      tenantId,
      isActive: true,
      events: { has: event },
    },
  });

  for (const webhook of webhooks) {
    deliverWebhook(webhook.id, event, payload).catch((err) => {
      logger.error('Webhook delivery error', { webhookId: webhook.id, error: err.message });
    });
  }
};
