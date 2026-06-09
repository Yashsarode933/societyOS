"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateComplaintStatusSchema = exports.createComplaintSchema = void 0;
const zod_1 = require("zod");
exports.createComplaintSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string().min(3).max(150),
        description: zod_1.z.string().min(10).max(5000),
        category: zod_1.z.string().min(2).max(80),
        priority: zod_1.z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
        imageUrls: zod_1.z.array(zod_1.z.string().url()).max(10).optional(),
    }),
});
exports.updateComplaintStatusSchema = zod_1.z.object({
    body: zod_1.z.object({
        status: zod_1.z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED']),
        assignedToId: zod_1.z.string().uuid().optional(),
        comment: zod_1.z.string().min(1).max(1500).optional(),
    }),
});
//# sourceMappingURL=complaints.schema.js.map