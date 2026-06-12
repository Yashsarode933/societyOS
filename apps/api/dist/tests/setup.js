"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const child_process_1 = require("child_process");
const db_1 = require("../config/db");
const redis_1 = __importDefault(require("../config/redis"));
beforeAll(async () => {
    (0, child_process_1.execSync)('npx prisma migrate deploy', {
        env: { ...process.env },
        stdio: 'inherit',
        cwd: process.cwd(),
    });
});
afterAll(async () => {
    await db_1.prisma.$disconnect();
    redis_1.default.disconnect();
});
afterEach(async () => {
    await db_1.prisma.complaintComment.deleteMany();
    await db_1.prisma.refreshToken.deleteMany();
    await db_1.prisma.notification.deleteMany();
    await db_1.prisma.payment.deleteMany();
    await db_1.prisma.booking.deleteMany();
    await db_1.prisma.complaint.deleteMany();
    await db_1.prisma.amenity.deleteMany();
    await db_1.prisma.document.deleteMany();
    await db_1.prisma.announcement.deleteMany();
    await db_1.prisma.subscription.deleteMany();
    await db_1.prisma.auditLog.deleteMany();
    await db_1.prisma.user.deleteMany();
    await db_1.prisma.tenant.deleteMany();
});
//# sourceMappingURL=setup.js.map