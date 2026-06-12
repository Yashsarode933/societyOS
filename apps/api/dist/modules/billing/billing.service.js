"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRevenueStats = exports.getPaymentHistory = exports.verifyPayment = exports.createRazorpayOrder = exports.generateMonthlyDues = void 0;
const client_1 = require("@prisma/client");
const crypto_1 = __importDefault(require("crypto"));
const razorpay_1 = __importDefault(require("razorpay"));
const db_1 = require("../../config/db");
const errorHandler_1 = require("../../middleware/errorHandler");
const auditLog_service_1 = require("../audit/auditLog.service");
const razorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new razorpay_1.default({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
    : null;
const generateMonthlyDues = async (tenantId, month, year, amount, actorId) => {
    const residents = await db_1.prisma.user.findMany({
        where: { tenantId, role: client_1.Role.RESIDENT, isActive: true },
        select: { id: true },
    });
    const dueDate = new Date(year, month - 1, 10);
    const result = await db_1.prisma.$transaction(residents.map((r) => db_1.prisma.payment.create({
        data: {
            tenantId,
            userId: r.id,
            amount,
            description: `Maintenance due for ${month}/${year}`,
            dueDate,
            month,
            year,
        },
    })));
    await (0, auditLog_service_1.recordAudit)({
        tenantId,
        userId: actorId,
        action: 'GENERATE_DUES',
        entity: 'Payment',
        newValue: { month, year, amount, count: result.length },
    });
    return { created: result.length };
};
exports.generateMonthlyDues = generateMonthlyDues;
const createRazorpayOrder = async (paymentId, tenantId, userId) => {
    const payment = await db_1.prisma.payment.findFirst({
        where: { id: paymentId, tenantId, userId },
    });
    if (!payment)
        throw new errorHandler_1.AppError('Payment not found', 404);
    if (payment.status === 'PAID')
        throw new errorHandler_1.AppError('Payment already completed', 409);
    if (!razorpay)
        throw new errorHandler_1.AppError('Razorpay is not configured', 500);
    // Razorpay receipt max length is 40 chars.
    // Keep full ids in notes; use a short, deterministic receipt.
    const receipt = `payment_${payment.id.replace(/-/g, '').slice(0, 30)}`;
    let order;
    try {
        order = (await razorpay.orders.create({
            amount: Math.round(payment.amount * 100),
            currency: 'INR',
            receipt,
            notes: { paymentId: payment.id, tenantId, userId },
        }));
    }
    catch (err) {
        const e = err;
        const details = e?.error?.description ||
            e?.error?.reason ||
            e?.message ||
            'Failed to create Razorpay order';
        throw new errorHandler_1.AppError(`Razorpay order creation failed: ${details}`, 500);
    }
    await db_1.prisma.payment.update({
        where: { id: payment.id },
        data: { razorpayOrderId: order.id },
    });
    return {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        paymentId: payment.id,
    };
};
exports.createRazorpayOrder = createRazorpayOrder;
const verifyPayment = async (razorpayOrderId, razorpayPaymentId, signature, tenantId, userId) => {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret)
        throw new errorHandler_1.AppError('Razorpay is not configured', 500);
    const expectedSignature = crypto_1.default
        .createHmac('sha256', secret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');
    if (expectedSignature !== signature) {
        throw new errorHandler_1.AppError('Invalid payment signature', 400);
    }
    const payment = await db_1.prisma.payment.findFirst({
        where: { razorpayOrderId, tenantId, userId },
    });
    if (!payment)
        throw new errorHandler_1.AppError('Payment record not found', 404);
    // Idempotency: skip if already paid
    if (payment.status === 'PAID')
        return payment;
    const updated = await db_1.prisma.$transaction(async (tx) => {
        const result = await tx.payment.update({
            where: { id: payment.id },
            data: {
                status: 'PAID',
                paidAt: new Date(),
                razorpayPaymentId,
            },
        });
        return result;
    });
    await (0, auditLog_service_1.recordAudit)({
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
exports.verifyPayment = verifyPayment;
const getPaymentHistory = async (tenantId, userId, role) => {
    const where = role === client_1.Role.RESIDENT
        ? { tenantId, userId }
        : { tenantId };
    return db_1.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
            user: { select: { firstName: true, lastName: true, email: true, flatNumber: true } },
        },
    });
};
exports.getPaymentHistory = getPaymentHistory;
const getRevenueStats = async (tenantId) => {
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        return { month: d.getMonth() + 1, year: d.getFullYear() };
    }).reverse();
    const rows = await Promise.all(months.map(async ({ month, year }) => {
        const result = await db_1.prisma.payment.aggregate({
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
    }));
    return rows;
};
exports.getRevenueStats = getRevenueStats;
//# sourceMappingURL=billing.service.js.map