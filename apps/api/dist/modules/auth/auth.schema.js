"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email('Invalid email address'),
        password: zod_1.z
            .string()
            .min(8, 'Password must be at least 8 characters')
            .regex(/[A-Z]/, 'Must contain uppercase letter')
            .regex(/[0-9]/, 'Must contain a number')
            .regex(/[^A-Za-z0-9]/, 'Must contain special character'),
        firstName: zod_1.z.string().min(2).max(50),
        lastName: zod_1.z.string().min(2).max(50),
        phone: zod_1.z.string().optional(),
        tenantSlug: zod_1.z.string().min(3).max(50),
        flatNumber: zod_1.z.string().optional(),
        block: zod_1.z.string().optional(),
    }),
});
exports.loginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(1),
        tenantSlug: zod_1.z.string().min(1),
    }),
});
exports.forgotPasswordSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        tenantSlug: zod_1.z.string().min(1),
    }),
});
exports.resetPasswordSchema = zod_1.z.object({
    body: zod_1.z.object({
        token: zod_1.z.string().min(1),
        password: zod_1.z
            .string()
            .min(8)
            .regex(/[A-Z]/)
            .regex(/[0-9]/)
            .regex(/[^A-Za-z0-9]/),
    }),
});
//# sourceMappingURL=auth.schema.js.map