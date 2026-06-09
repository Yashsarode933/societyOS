"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPaymentSchema = exports.createOrderSchema = exports.generateDuesSchema = void 0;
const zod_1 = require("zod");
exports.generateDuesSchema = zod_1.z.object({
    body: zod_1.z.object({
        month: zod_1.z.number().int().min(1).max(12),
        year: zod_1.z.number().int().min(2020).max(2200),
        amount: zod_1.z.number().positive(),
    }),
});
exports.createOrderSchema = zod_1.z.object({
    body: zod_1.z.object({
        paymentId: zod_1.z.string().uuid(),
    }),
});
exports.verifyPaymentSchema = zod_1.z.object({
    body: zod_1.z.object({
        razorpayOrderId: zod_1.z.string().min(1),
        razorpayPaymentId: zod_1.z.string().min(1),
        signature: zod_1.z.string().min(1),
    }),
});
//# sourceMappingURL=billing.schema.js.map