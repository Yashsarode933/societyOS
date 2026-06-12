"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordAudit = void 0;
const db_1 = require("../../config/db");
const recordAudit = async (params) => {
    try {
        await db_1.prisma.auditLog.create({ data: params });
    }
    catch {
        // Audit failures must never crash the main flow
    }
};
exports.recordAudit = recordAudit;
//# sourceMappingURL=auditLog.service.js.map