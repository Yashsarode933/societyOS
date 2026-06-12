"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAnnouncementsSchema = exports.updateAnnouncementSchema = exports.createAnnouncementSchema = void 0;
const zod_1 = require("zod");
exports.createAnnouncementSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string().min(3).max(200),
        content: zod_1.z.string().min(1).max(5000),
        isPinned: zod_1.z.boolean().optional(),
        expiresAt: zod_1.z.string().optional(),
    }),
});
exports.updateAnnouncementSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string().min(3).max(200).optional(),
        content: zod_1.z.string().min(1).max(5000).optional(),
        isPinned: zod_1.z.boolean().optional(),
        expiresAt: zod_1.z.string().optional(),
    }),
});
exports.listAnnouncementsSchema = zod_1.z.object({
    query: zod_1.z.object({
        page: zod_1.z.string().optional(),
        limit: zod_1.z.string().optional(),
        onlyActive: zod_1.z.string().optional(),
    }),
});
//# sourceMappingURL=announcements.schema.js.map