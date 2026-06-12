"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleRazorpayWebhook = void 0;
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("../../config/db");
const logger_1 = __importDefault(require("../../config/logger"));
const handleRazorpayWebhook = async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    const body = JSON.stringify(req.body);
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
        return res.status(500).json({ error: 'Webhook secret not configured' });
    }
    const expectedSignature = crypto_1.default.createHmac('sha256', secret).update(body).digest('hex');
    if (signature !== expectedSignature) {
        logger_1.default.warn('Invalid Razorpay webhook signature');
        return res.status(400).json({ error: 'Invalid signature' });
    }
    const { event, payload } = req.body;
    try {
        switch (event) {
            case 'payment.captured':
                if (payload.payment?.entity.order_id) {
                    // Idempotency: only update records that are not yet PAID
                    await db_1.prisma.payment.updateMany({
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
                    await db_1.prisma.tenant.updateMany({
                        where: { razorpaySubId: payload.subscription.entity.id },
                        data: { status: 'ACTIVE', plan: 'PRO' },
                    });
                }
                break;
            case 'subscription.cancelled':
                if (payload.subscription?.entity.id) {
                    await db_1.prisma.tenant.updateMany({
                        where: { razorpaySubId: payload.subscription.entity.id },
                        data: { status: 'CANCELLED' },
                    });
                }
                break;
            default:
                break;
        }
        return res.json({ received: true });
    }
    catch (err) {
        logger_1.default.error('Webhook processing error:', err);
        return res.status(500).json({ error: 'Webhook processing failed' });
    }
};
exports.handleRazorpayWebhook = handleRazorpayWebhook;
//# sourceMappingURL=webhook.handler.js.map