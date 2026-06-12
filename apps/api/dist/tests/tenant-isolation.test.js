"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../app"));
const helpers_1 = require("./helpers");
const loginAs = async (email, tenantSlug) => {
    const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/login').send({
        email,
        password: helpers_1.testPassword,
        tenantSlug,
    });
    return res.body.data.accessToken;
};
describe('Tenant isolation', () => {
    it('keeps complaints scoped to the authenticated tenant', async () => {
        const societyA = await (0, helpers_1.createTenantWithUsers)('society-a');
        const societyB = await (0, helpers_1.createTenantWithUsers)('society-b');
        const tokenA = await loginAs(societyA.resident.email, societyA.tenant.slug);
        const tokenB = await loginAs(societyB.resident.email, societyB.tenant.slug);
        const created = await (0, supertest_1.default)(app_1.default)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${tokenA}`)
            .send({
            title: 'Society A only complaint',
            description: 'This complaint belongs to society A tenant scope',
            category: 'Security',
            priority: 'HIGH',
        });
        expect(created.status).toBe(201);
        const listA = await (0, supertest_1.default)(app_1.default)
            .get('/api/complaints')
            .set('Authorization', `Bearer ${tokenA}`);
        const listB = await (0, supertest_1.default)(app_1.default)
            .get('/api/complaints')
            .set('Authorization', `Bearer ${tokenB}`);
        expect(listA.status).toBe(200);
        expect(listB.status).toBe(200);
        const idsA = listA.body.data.map((c) => c.id);
        const idsB = listB.body.data.map((c) => c.id);
        expect(idsA).toContain(created.body.data.id);
        expect(idsB).not.toContain(created.body.data.id);
    });
    it('prevents cross-tenant complaint status updates', async () => {
        const societyA = await (0, helpers_1.createTenantWithUsers)('cross-a');
        const societyB = await (0, helpers_1.createTenantWithUsers)('cross-b');
        const tokenA = await loginAs(societyA.resident.email, societyA.tenant.slug);
        const tokenBManager = await loginAs(societyB.manager.email, societyB.tenant.slug);
        const created = await (0, supertest_1.default)(app_1.default)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${tokenA}`)
            .send({
            title: 'Cross tenant update attempt',
            description: 'Created in society A',
            category: 'Maintenance',
        });
        const update = await (0, supertest_1.default)(app_1.default)
            .patch(`/api/complaints/${created.body.data.id}/status`)
            .set('Authorization', `Bearer ${tokenBManager}`)
            .send({ status: 'IN_PROGRESS' });
        expect(update.status).toBe(404);
    });
});
//# sourceMappingURL=tenant-isolation.test.js.map