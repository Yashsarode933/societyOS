"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    // Seed super admin
    const hashedPassword = await bcryptjs_1.default.hash('SuperAdmin@123', 12);
    const superAdminTenant = await prisma.tenant.upsert({
        where: { slug: 'platform-admin' },
        update: {},
        create: {
            name: 'Platform Admin',
            slug: 'platform-admin',
            status: 'ACTIVE',
            plan: 'ENTERPRISE',
        },
    });
    await prisma.user.upsert({
        where: {
            email_tenantId: {
                email: 'admin@societyos.com',
                tenantId: superAdminTenant.id,
            },
        },
        update: {},
        create: {
            email: 'admin@societyos.com',
            password: hashedPassword,
            firstName: 'Super',
            lastName: 'Admin',
            role: client_1.Role.SUPER_ADMIN,
            isEmailVerified: true,
            tenantId: superAdminTenant.id,
        },
    });
    // Demo society
    const demoTenant = await prisma.tenant.upsert({
        where: { slug: 'green-valley' },
        update: {},
        create: {
            name: 'Green Valley Society',
            slug: 'green-valley',
            address: '123 MG Road',
            city: 'Nashik',
            state: 'Maharashtra',
            pincode: '422001',
            status: 'ACTIVE',
            plan: 'PRO',
        },
    });
    const managerPassword = await bcryptjs_1.default.hash('Manager@123', 12);
    await prisma.user.upsert({
        where: {
            email_tenantId: {
                email: 'manager@greenvalley.com',
                tenantId: demoTenant.id,
            },
        },
        update: {},
        create: {
            email: 'manager@greenvalley.com',
            password: managerPassword,
            firstName: 'Rahul',
            lastName: 'Sharma',
            role: client_1.Role.MANAGER,
            isEmailVerified: true,
            tenantId: demoTenant.id,
        },
    });
    const residentPassword = await bcryptjs_1.default.hash('Resident@123', 12);
    await prisma.user.upsert({
        where: {
            email_tenantId: {
                email: 'resident@greenvalley.com',
                tenantId: demoTenant.id,
            },
        },
        update: {},
        create: {
            email: 'resident@greenvalley.com',
            password: residentPassword,
            firstName: 'Priya',
            lastName: 'Patel',
            role: client_1.Role.RESIDENT,
            flatNumber: 'A-101',
            block: 'A',
            floor: 1,
            isEmailVerified: true,
            tenantId: demoTenant.id,
        },
    });
    // eslint-disable-next-line no-console
    console.log('✅ Seed completed');
}
main().catch(console.error).finally(() => prisma.$disconnect());
//# sourceMappingURL=seed.js.map