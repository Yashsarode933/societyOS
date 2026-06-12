"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTenantWithUsers = exports.testPassword = void 0;
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = require("../config/db");
exports.testPassword = 'TestPass@123';
const createTenantWithUsers = async (slug) => {
    const tenant = await db_1.prisma.tenant.create({
        data: {
            name: `Society ${slug}`,
            slug,
            status: 'ACTIVE',
            plan: 'PRO',
        },
    });
    const passwordHash = await bcryptjs_1.default.hash(exports.testPassword, 12);
    const resident = await db_1.prisma.user.create({
        data: {
            email: `resident-${slug}@test.com`,
            password: passwordHash,
            firstName: 'Resident',
            lastName: slug,
            role: client_1.Role.RESIDENT,
            tenantId: tenant.id,
            isEmailVerified: true,
            flatNumber: 'A-101',
        },
    });
    const manager = await db_1.prisma.user.create({
        data: {
            email: `manager-${slug}@test.com`,
            password: passwordHash,
            firstName: 'Manager',
            lastName: slug,
            role: client_1.Role.MANAGER,
            tenantId: tenant.id,
            isEmailVerified: true,
        },
    });
    return { tenant, resident, manager };
};
exports.createTenantWithUsers = createTenantWithUsers;
//# sourceMappingURL=helpers.js.map