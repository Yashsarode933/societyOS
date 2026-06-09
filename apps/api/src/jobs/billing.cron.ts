import cron from 'node-cron';
import logger from '../config/logger';
import { prisma } from '../config/db';
import { sendPaymentReminderEmail } from '../modules/notifications/email.templates';

export const startBillingCron = () => {
  cron.schedule('0 9 1 * *', async () => {
    logger.info('Running monthly billing job...');
    try {
      const tenants = await prisma.tenant.findMany({
        where: { status: 'ACTIVE' },
        include: { users: { where: { role: 'RESIDENT', isActive: true } } },
      });

      const now = new Date();
      const dueDate = new Date(now.getFullYear(), now.getMonth(), 10);

      for (const tenant of tenants) {
        for (const user of tenant.users) {
          await prisma.payment.create({
            data: {
              tenantId: tenant.id,
              userId: user.id,
              amount: 2000,
              description: `Maintenance for ${now.toLocaleString('default', {
                month: 'long',
              })} ${now.getFullYear()}`,
              dueDate,
              month: now.getMonth() + 1,
              year: now.getFullYear(),
            },
          });
        }
      }

      logger.info(`Billing records created for ${tenants.length} societies`);
    } catch (err) {
      logger.error('Billing cron error:', err);
    }
  });

  cron.schedule('0 10 8 * *', async () => {
    logger.info('Running payment reminder job...');
    try {
      const dueSoonPayments = await prisma.payment.findMany({
        where: {
          status: 'PENDING',
          dueDate: { lte: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) },
        },
        include: { user: true },
      });

      for (const payment of dueSoonPayments) {
        await sendPaymentReminderEmail(
          payment.user.email,
          payment.user.firstName,
          payment.amount,
          payment.dueDate.toLocaleDateString('en-IN')
        );
      }
    } catch (err) {
      logger.error('Reminder cron error:', err);
    }
  });
};

