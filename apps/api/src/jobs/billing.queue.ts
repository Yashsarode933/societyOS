import { Job, JobsOptions, Queue, Worker } from 'bullmq';
import logger from '../config/logger';
import { prisma } from '../config/db';
import { queueConnection } from '../config/queue';
import { sendPaymentReminderEmail } from '../modules/notifications/email.templates';

const BILLING_QUEUE = 'billing';

type GenerateMonthlyDuesJob = {
  name: 'generate-monthly-dues';
  month: number;
  year: number;
  amount: number;
};

type SendPaymentRemindersJob = {
  name: 'send-payment-reminders';
  dueWithinDays: number;
};

type BillingJob = GenerateMonthlyDuesJob | SendPaymentRemindersJob;

const defaultJobOptions: JobsOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 60_000 },
  removeOnComplete: { age: 7 * 24 * 60 * 60, count: 100 },
  removeOnFail: { age: 30 * 24 * 60 * 60, count: 500 },
};

// Check if Redis connection is working. isReady, not ping(): with
// maxRetriesPerRequest: null a queued ping would hang forever while
// connecting, instead of failing fast like the old maxRetriesPerRequest: 1.
const checkRedisConnection = async (): Promise<boolean> => {
  return queueConnection.status === 'ready';
};

// add() can wait indefinitely: with maxRetriesPerRequest: null, commands sent
// while reconnecting stay queued (enableOfflineQueue) and resolve only when
// Redis is back. The status check above is racy, so bound the await. A late
// execution after the deadline is safe: jobs are deduped by jobId and are
// data-driven (dues) or window-relative (reminders), so they just run late.
const ENQUEUE_DEADLINE_MS = 10_000;
const enqueueDeadline = (ms: number) =>
  new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error(`enqueue deadline (${ms}ms)`)), ms).unref()
  );

// Try to create queue, return null if Redis unavailable
let _billingQueue: Queue<BillingJob> | null = null;
try {
  _billingQueue = new Queue<BillingJob>(BILLING_QUEUE, {
    connection: queueConnection,
    defaultJobOptions,
  });
} catch (e) {
  // Redis not available - features requiring queue will be disabled
}

export const billingQueue = _billingQueue;

export const enqueueMonthlyDuesJob = async (data: Omit<GenerateMonthlyDuesJob, 'name'>) => {
  if (!_billingQueue || !(await checkRedisConnection())) {
    logger.warn('Redis unavailable - skipping monthly dues job enqueue');
    return null;
  }
  return Promise.race([
    _billingQueue.add(
      'generate-monthly-dues',
      { name: 'generate-monthly-dues', ...data },
      { jobId: `monthly-dues:${data.year}:${data.month}` }
    ),
    enqueueDeadline(ENQUEUE_DEADLINE_MS),
  ]);
};

export const enqueuePaymentRemindersJob = async (
  data: Omit<SendPaymentRemindersJob, 'name'>
) => {
  if (!_billingQueue || !(await checkRedisConnection())) {
    logger.warn('Redis unavailable - skipping payment reminders job enqueue');
    return null;
  }
  const today = new Date().toISOString().slice(0, 10);
  return Promise.race([
    _billingQueue.add(
      'send-payment-reminders',
      { name: 'send-payment-reminders', ...data },
      { jobId: `payment-reminders:${today}` }
    ),
    enqueueDeadline(ENQUEUE_DEADLINE_MS),
  ]);
};

const generateMonthlyDues = async (job: Job<GenerateMonthlyDuesJob>) => {
  const { month, year, amount } = job.data;
  const tenants = await prisma.tenant.findMany({
    where: { status: 'ACTIVE' },
    include: { users: { where: { role: 'RESIDENT', isActive: true } } },
  });

  const dueDate = new Date(year, month - 1, 10);
  let created = 0;
  let skipped = 0;

  for (const tenant of tenants) {
    for (const user of tenant.users) {
      const existing = await prisma.payment.findFirst({
        where: { tenantId: tenant.id, userId: user.id, month, year },
        select: { id: true },
      });

      if (existing) {
        skipped += 1;
        continue;
      }

      await prisma.payment.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          amount,
          description: `Maintenance for ${month}/${year}`,
          dueDate,
          month,
          year,
        },
      });
      created += 1;
    }
  }

  logger.info('Monthly billing job completed', { created, skipped, tenants: tenants.length });
  return { created, skipped, tenants: tenants.length };
};

const sendPaymentReminders = async (job: Job<SendPaymentRemindersJob>) => {
  const dueSoonPayments = await prisma.payment.findMany({
    where: {
      status: 'PENDING',
      dueDate: { lte: new Date(Date.now() + job.data.dueWithinDays * 24 * 60 * 60 * 1000) },
    },
    include: { user: true, tenant: true },
  });

  for (const payment of dueSoonPayments) {
    await sendPaymentReminderEmail(
      payment.user.email,
      payment.user.firstName,
      payment.amount,
      payment.dueDate.toLocaleDateString('en-IN'),
      payment.tenantId
    );
  }

  logger.info('Payment reminder job completed', { reminders: dueSoonPayments.length });
  return { reminders: dueSoonPayments.length };
};

export const startBillingWorker = () => {
  // Start unconditionally: with maxRetriesPerRequest: null the BullMQ worker
  // reconnects on its own, so a Redis outage at boot no longer leaves jobs
  // queued with no consumer. A one-shot readiness gate meant the worker
  // never started when Redis came up a few seconds later.
  try {
    const worker = new Worker<BillingJob>(
      BILLING_QUEUE,
      async (job) => {
        if (job.name === 'generate-monthly-dues') {
          return generateMonthlyDues(job as Job<GenerateMonthlyDuesJob>);
        }
        if (job.name === 'send-payment-reminders') {
          return sendPaymentReminders(job as Job<SendPaymentRemindersJob>);
        }
        throw new Error(`Unknown billing job: ${job.name}`);
      },
      { connection: queueConnection, concurrency: 2 }
    );

    worker.on('failed', (job, error) => {
      logger.error('Billing job failed', { jobId: job?.id, jobName: job?.name, error });
    });

    // Non-connection errors are emitted on the worker; with no 'error'
    // listener that throws, and server.ts's uncaughtException handler then
    // closes the API. Log them instead.
    worker.on('error', (error) => {
      logger.error('Billing worker error', { error });
    });

    worker.on('completed', (job) => {
      logger.info('Billing job completed', { jobId: job.id, jobName: job.name });
    });

    return worker;
  } catch (err) {
    logger.warn('Failed to start billing worker:', (err as Error).message);
    return null;
  }
};
