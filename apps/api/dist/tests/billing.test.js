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
describe('Billing API', () => {
    it('allows manager to generate monthly dues', async () => {
        const { tenant, manager } = await (0, helpers_1.createTenantWithUsers)('billing-gen');
        const token = await loginAs(manager.email, tenant.slug);
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/billing/generate-dues')
            .set('Authorization', `Bearer ${token}`)
            .send({ month: 6, year: 2030, amount: 2000 });
        expect(res.status).toBe(201);
        // 1 resident was created by helper
        expect(res.body.data.created).toBe(1);
    });
    it('prevents resident from generating dues', async () => {
        const { tenant, resident } = await (0, helpers_1.createTenantWithUsers)('billing-rbac');
        const token = await loginAs(resident.email, tenant.slug);
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/billing/generate-dues')
            .set('Authorization', `Bearer ${token}`)
            .send({ month: 6, year: 2030, amount: 2000 });
        expect(res.status).toBe(403);
    });
    it('returns only resident-own payments for RESIDENT role', async () => {
        const { tenant, manager, resident } = await (0, helpers_1.createTenantWithUsers)('billing-visibility');
        const managerToken = await loginAs(manager.email, tenant.slug);
        const residentToken = await loginAs(resident.email, tenant.slug);
        // Generate dues
        await (0, supertest_1.default)(app_1.default)
            .post('/api/billing/generate-dues')
            .set('Authorization', `Bearer ${managerToken}`)
            .send({ month: 7, year: 2030, amount: 1500 });
        const managerHistory = await (0, supertest_1.default)(app_1.default)
            .get('/api/billing/my')
            .set('Authorization', `Bearer ${managerToken}`);
        const residentHistory = await (0, supertest_1.default)(app_1.default)
            .get('/api/billing/my')
            .set('Authorization', `Bearer ${residentToken}`);
        expect(managerHistory.status).toBe(200);
        expect(residentHistory.status).toBe(200);
        // Manager sees all tenant payments; resident sees only their own
        const managerIds = managerHistory.body.data.map((p) => p.userId);
        const residentIds = residentHistory.body.data.map((p) => p.userId);
        expect(managerIds.length).toBeGreaterThanOrEqual(residentIds.length);
        residentIds.forEach((id) => expect(id).toBe(resident.id));
    });
    it('logs audit entry on dues generation', async () => {
        const { tenant, manager } = await (0, helpers_1.createTenantWithUsers)('billing-audit');
        const token = await loginAs(manager.email, tenant.slug);
        await (0, supertest_1.default)(app_1.default)
            .post('/api/billing/generate-dues')
            .set('Authorization', `Bearer ${token}`)
            .send({ month: 8, year: 2030, amount: 1800 });
        const audit = await db_1.prisma.auditLog.findFirst({
            where: { tenantId: tenant.id, entity: 'Payment', action: 'GENERATE_DUES' },
        });
        expect(audit).not.toBeNull();
    });
    it('returns revenue stats for manager', async () => {
        const { tenant, manager } = await (0, helpers_1.createTenantWithUsers)('billing-stats');
        const token = await loginAs(manager.email, tenant.slug);
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/billing/revenue-stats')
            .set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
    });
});
//# sourceMappingURL=billing.test.js.map