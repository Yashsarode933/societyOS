"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../app"));
const db_1 = require("../config/db");
const helpers_1 = require("./helpers");
const jest_mocks_1 = require("./jest.mocks");
const loginAs = async (email, tenantSlug) => {
    const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/login').send({
        email,
        password: helpers_1.testPassword,
        tenantSlug,
    });
    return res.body.data.accessToken;
};
describe('Complaints API', () => {
    beforeEach(() => {
        jest_mocks_1.emitMock.mockClear();
    });
    it('creates complaint, emits socket event, and notifies managers', async () => {
        const { tenant, resident, manager } = await (0, helpers_1.createTenantWithUsers)('complaint-create');
        const token = await loginAs(resident.email, tenant.slug);
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${token}`)
            .send({
            title: 'Water leakage',
            description: 'Leak in corridor near flat A-101',
            category: 'Plumbing',
            priority: 'HIGH',
        });
        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(jest_mocks_1.emitMock).toHaveBeenCalled();
        const managerNotifications = await db_1.prisma.notification.findMany({
            where: { userId: manager.id, tenantId: tenant.id },
        });
        expect(managerNotifications.length).toBeGreaterThan(0);
    });
    it('allows manager to update complaint status and notifies resident', async () => {
        const { tenant, resident, manager } = await (0, helpers_1.createTenantWithUsers)('complaint-update');
        const residentToken = await loginAs(resident.email, tenant.slug);
        const managerToken = await loginAs(manager.email, tenant.slug);
        const created = await (0, supertest_1.default)(app_1.default)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${residentToken}`)
            .send({
            title: 'Broken lift',
            description: 'Lift not working since morning',
            category: 'Maintenance',
        });
        const updated = await (0, supertest_1.default)(app_1.default)
            .patch(`/api/complaints/${created.body.data.id}/status`)
            .set('Authorization', `Bearer ${managerToken}`)
            .send({
            status: 'IN_PROGRESS',
            comment: 'Technician assigned',
        });
        expect(updated.status).toBe(200);
        expect(updated.body.data.status).toBe('IN_PROGRESS');
        const residentNotification = await db_1.prisma.notification.findFirst({
            where: {
                userId: resident.id,
                tenantId: tenant.id,
                type: 'COMPLAINT_UPDATE',
            },
            orderBy: { createdAt: 'desc' },
        });
        expect(residentNotification).not.toBeNull();
    });
    it('blocks resident from updating complaint status', async () => {
        const { tenant, resident } = await (0, helpers_1.createTenantWithUsers)('complaint-rbac');
        const token = await loginAs(resident.email, tenant.slug);
        const created = await (0, supertest_1.default)(app_1.default)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${token}`)
            .send({
            title: 'Noise complaint',
            description: 'Loud music after 10 PM',
            category: 'Noise',
        });
        const update = await (0, supertest_1.default)(app_1.default)
            .patch(`/api/complaints/${created.body.data.id}/status`)
            .set('Authorization', `Bearer ${token}`)
            .send({ status: 'RESOLVED' });
        expect(update.status).toBe(403);
    });
});
//# sourceMappingURL=complaints.test.js.map