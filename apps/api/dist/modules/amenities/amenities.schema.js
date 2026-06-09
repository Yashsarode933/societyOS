"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookAmenitySchema = exports.createAmenitySchema = void 0;
const zod_1 = require("zod");
exports.createAmenitySchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2).max(120),
        description: zod_1.z.string().optional(),
        capacity: zod_1.z.number().int().min(1).optional(),
        openTime: zod_1.z.string().default('06:00').optional(),
        closeTime: zod_1.z.string().default('22:00').optional(),
        pricePerHour: zod_1.z.number().min(0).optional(),
        imageUrl: zod_1.z.string().url().optional(),
    }),
});
exports.bookAmenitySchema = zod_1.z.object({
    body: zod_1.z.object({
        amenityId: zod_1.z.string().uuid(),
        date: zod_1.z.string(),
        startTime: zod_1.z.string(),
        endTime: zod_1.z.string(),
        notes: zod_1.z.string().max(1000).optional(),
    }),
});
//# sourceMappingURL=amenities.schema.js.map