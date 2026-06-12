"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listDocumentsSchema = exports.updateDocumentSchema = exports.createDocumentSchema = void 0;
const zod_1 = require("zod");
exports.createDocumentSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(1).max(200),
        description: zod_1.z.string().max(2000).optional(),
        fileUrl: zod_1.z.string().url(),
        fileType: zod_1.z.string().min(1).max(100),
        fileSize: zod_1.z.number().int().nonnegative(),
        category: zod_1.z.string().max(80).optional(),
        isPublic: zod_1.z.boolean().optional(),
    }),
});
exports.updateDocumentSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(1).max(200).optional(),
        description: zod_1.z.string().max(2000).optional(),
        category: zod_1.z.string().max(80).optional(),
        isPublic: zod_1.z.boolean().optional(),
    }),
});
exports.listDocumentsSchema = zod_1.z.object({
    query: zod_1.z.object({
        category: zod_1.z.string().optional(),
        page: zod_1.z.string().optional(),
        limit: zod_1.z.string().optional(),
    }),
});
//# sourceMappingURL=documents.schema.js.map