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
    const demoAmenities = [
        {
            name: 'Clubhouse',
            description: 'Air-conditioned community hall for events',
            capacity: 80,
            openTime: '08:00',
            closeTime: '22:00',
            pricePerHour: 500,
        },
        {
            name: 'Swimming Pool',
            description: 'Outdoor pool with changing rooms',
            capacity: 30,
            openTime: '06:00',
            closeTime: '20:00',
            pricePerHour: 200,
        },
        {
            name: 'Tennis Court',
            description: 'Floodlit hard court',
            capacity: 4,
            openTime: '06:00',
            closeTime: '21:00',
            pricePerHour: 150,
        },
    ];
    for (const amenity of demoAmenities) {
        const existing = await prisma.amenity.findFirst({
            where: { tenantId: demoTenant.id, name: amenity.name },
        });
        if (!existing) {
            await prisma.amenity.create({
                data: { ...amenity, tenantId: demoTenant.id },
            });
        }
    }
    const resident = await prisma.user.findUnique({
        where: {
            email_tenantId: { email: 'resident@greenvalley.com', tenantId: demoTenant.id },
        },
    });
    if (resident) {
        const now = new Date();
        const existingDue = await prisma.payment.findFirst({
            where: {
                tenantId: demoTenant.id,
                userId: resident.id,
                month: now.getMonth() + 1,
                year: now.getFullYear(),
                status: 'PENDING',
            },
        });
        if (!existingDue) {
            await prisma.payment.create({
                data: {
                    tenantId: demoTenant.id,
                    userId: resident.id,
                    amount: 2500,
                    description: `Maintenance due for ${now.getMonth() + 1}/${now.getFullYear()}`,
                    dueDate: new Date(now.getFullYear(), now.getMonth(), 10),
                    month: now.getMonth() + 1,
                    year: now.getFullYear(),
                    status: 'PENDING',
                },
            });
        }
    }
    // eslint-disable-next-line no-console
    console.log('✅ Seed completed');
}
main().catch(console.error).finally(() => prisma.$disconnect());
//# sourceMappingURL=seed.js.map