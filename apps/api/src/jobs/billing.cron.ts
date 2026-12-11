import cron from 'node-cron';
import logger from '../config/logger';
import { enqueueMonthlyDuesJob, enqueuePaymentRemindersJob } from './billing.queue';

export const startBillingCron = () => {
  cron.schedule('0 9 1 * *', async () => {
    logger.info('Queueing monthly billing job...');
    try {
      const now = new Date();
      await enqueueMonthlyDuesJob({
        amount: Number(process.env.MONTHLY_MAINTENANCE_AMOUNT || 2000),
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      });
    } catch (err) {
      logger.error('Billing queue error:', err);
    }
  });

  cron.schedule('0 10 8 * *', async () => {
    logger.info('Queueing payment reminder job...');
    try {
      await enqueuePaymentRemindersJob({ dueWithinDays: 3 });
    } catch (err) {
      logger.error('Reminder queue error:', err);
    }
  });
};
