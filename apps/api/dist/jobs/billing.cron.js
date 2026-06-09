"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startBillingCron = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const logger_1 = __importDefault(require("../config/logger"));
const db_1 = require("../config/db");
const email_templates_1 = require("../modules/notifications/email.templates");
const startBillingCron = () => {
    node_cron_1.default.schedule('0 9 1 * *', async () => {
        logger_1.default.info('Running monthly billing job...');
        try {
            const tenants = await db_1.prisma.tenant.findMany({
                where: { status: 'ACTIVE' },
                include: { users: { where: { role: 'RESIDENT', isActive: true } } },
            });
            const now = new Date();
            const dueDate = new Date(now.getFullYear(), now.getMonth(), 10);
            for (const tenant of tenants) {
                for (const user of tenant.users) {
                    await db_1.prisma.payment.create({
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
            logger_1.default.info(`Billing records created for ${tenants.length} societies`);
        }
        catch (err) {
            logger_1.default.error('Billing cron error:', err);
        }
    });
    node_cron_1.default.schedule('0 10 8 * *', async () => {
        logger_1.default.info('Running payment reminder job...');
        try {
            const dueSoonPayments = await db_1.prisma.payment.findMany({
                where: {
                    status: 'PENDING',
                    dueDate: { lte: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) },
                },
                include: { user: true },
            });
            for (const payment of dueSoonPayments) {
                await (0, email_templates_1.sendPaymentReminderEmail)(payment.user.email, payment.user.firstName, payment.amount, payment.dueDate.toLocaleDateString('en-IN'));
            }
        }
        catch (err) {
            logger_1.default.error('Reminder cron error:', err);
        }
    });
};
exports.startBillingCron = startBillingCron;
//# sourceMappingURL=billing.cron.js.map