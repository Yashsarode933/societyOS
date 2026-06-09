"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateSocietySchema = exports.createSocietySchema = void 0;
const zod_1 = require("zod");
exports.createSocietySchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2).max(120),
        slug: zod_1.z
            .string()
            .min(3)
            .max(80)
            .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, hyphen'),
        address: zod_1.z.string().optional(),
        city: zod_1.z.string().optional(),
        state: zod_1.z.string().optional(),
        pincode: zod_1.z.string().optional(),
        phone: zod_1.z.string().optional(),
        email: zod_1.z.string().email().optional(),
    }),
});
exports.updateSocietySchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2).max(120).optional(),
        address: zod_1.z.string().optional(),
        city: zod_1.z.string().optional(),
        state: zod_1.z.string().optional(),
        pincode: zod_1.z.string().optional(),
        phone: zod_1.z.string().optional(),
        email: zod_1.z.string().email().optional(),
        logoUrl: zod_1.z.string().url().optional(),
    }),
});
//# sourceMappingURL=societies.schema.js.map