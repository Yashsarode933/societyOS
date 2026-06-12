"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../app"));
const db_1 = require("../config/db");
const helpers_1 = require("./helpers");
const loginAs = async (email, tenantSlug) => {
    const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/login').send({ email, password: helpers_1.testPassword, tenantSlug });
    return res.body.data.accessToken;
};
describe('Notifications API', () => {
    it('creates a notification when complaint is raised and manager can see it', async () => {
        const { tenant, resident, manager } = await (0, helpers_1.createTenantWithUsers)('notif-create');
        const residentToken = await loginAs(resident.email, tenant.slug);
        const managerToken = await loginAs(manager.email, tenant.slug);
        await (0, supertest_1.default)(app_1.default)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${residentToken}`)
            .send({ title: 'Broken elevator', description: 'Not working', category: 'Maintenance' });
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/notifications')
            .set('Authorization', `Bearer ${managerToken}`);
        expect(res.status).toBe(200);
        expect(res.body.data.length).toBeGreaterThan(0);
    });
    it('marks all notifications as read', async () => {
        const { tenant, resident, manager } = await (0, helpers_1.createTenantWithUsers)('notif-read');
        const residentToken = await loginAs(resident.email, tenant.slug);
        const managerToken = await loginAs(manager.email, tenant.slug);
        // Create some notifications via a complaint
        await (0, supertest_1.default)(app_1.default)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${residentToken}`)
            .send({ title: 'Leak', description: 'Water leak', category: 'Plumbing' });
        // Confirm unread exist
        const before = await (0, supertest_1.default)(app_1.default)
            .get('/api/notifications')
            .set('Authorization', `Bearer ${managerToken}`);
        const unreadBefore = await db_1.prisma.notification.count({
            where: { userId: manager.id, tenantId: tenant.id, isRead: false },
        });
        expect(unreadBefore).toBeGreaterThan(0);
        // Mark all read
        const markRes = await (0, supertest_1.default)(app_1.default)
            .patch('/api/notifications/read-all')
            .set('Authorization', `Bearer ${managerToken}`);
        expect(markRes.status).toBe(200);
        const unreadAfter = await db_1.prisma.notification.count({
            where: { userId: manager.id, tenantId: tenant.id, isRead: false },
        });
        expect(unreadAfter).toBe(0);
        // Suppress unused variable warning
        void before;
    });
    it('paginates notifications correctly', async () => {
        const { tenant, manager } = await (0, helpers_1.createTenantWithUsers)('notif-page');
        const managerToken = await loginAs(manager.email, tenant.slug);
        // Seed 3 notifications directly
        await db_1.prisma.notification.createMany({
            data: Array.from({ length: 3 }, (_, i) => ({
                userId: manager.id,
                tenantId: tenant.id,
                type: 'SYSTEM',
                title: `Notice ${i}`,
                message: `Message ${i}`,
            })),
        });
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/notifications?page=1&limit=2')
            .set('Authorization', `Bearer ${managerToken}`);
        expect(res.status).toBe(200);
        expect(res.body.data.length).toBe(2);
        expect(res.body.meta.total).toBeGreaterThanOrEqual(3);
    });
    it('does not expose another tenant member notifications', async () => {
        const societyA = await (0, helpers_1.createTenantWithUsers)('notif-iso-a');
        const societyB = await (0, helpers_1.createTenantWithUsers)('notif-iso-b');
        const tokenB = await loginAs(societyB.manager.email, societyB.tenant.slug);
        // Create a notification for society A's manager directly
        await db_1.prisma.notification.create({
            data: {
                userId: societyA.manager.id,
                tenantId: societyA.tenant.id,
                type: 'SYSTEM',
                title: 'Private',
                message: 'Only for A',
            },
        });
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/notifications')
            .set('Authorization', `Bearer ${tokenB}`);
        expect(res.status).toBe(200);
        const ids = res.body.data.map((n) => n.userId);
        expect(ids).not.toContain(societyA.manager.id);
    });
});
//# sourceMappingURL=notifications.test.js.map