"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const db_1 = require("../config/db");
const app_1 = __importDefault(require("../app"));
const helpers_1 = require("./helpers");
const loginAs = async (email, tenantSlug) => {
    const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/login').send({ email, password: helpers_1.testPassword, tenantSlug });
    return res.body.data.accessToken;
};
// Create a SUPER_ADMIN user for platform analytics tests
const createSuperAdmin = async () => {
    const bcrypt = await Promise.resolve().then(() => __importStar(require('bcryptjs')));
    const hash = await bcrypt.hash(helpers_1.testPassword, 12);
    // SUPER_ADMIN exists outside a specific tenant; use a fixed test tenant
    const tenant = await db_1.prisma.tenant.upsert({
        where: { slug: 'super-admin-tenant' },
        update: {},
        create: { name: 'Super Admin Tenant', slug: 'super-admin-tenant', status: 'ACTIVE', plan: 'ENTERPRISE' },
    });
    const admin = await db_1.prisma.user.upsert({
        where: { email_tenantId: { email: 'superadmin@test.com', tenantId: tenant.id } },
        update: {},
        create: {
            email: 'superadmin@test.com',
            password: hash,
            firstName: 'Super',
            lastName: 'Admin',
            role: 'SUPER_ADMIN',
            tenantId: tenant.id,
            isEmailVerified: true,
        },
    });
    return { tenant, admin };
};
describe('Analytics API', () => {
    it('returns tenant analytics for any authenticated member', async () => {
        const { tenant, resident } = await (0, helpers_1.createTenantWithUsers)('analytics-tenant');
        const token = await loginAs(resident.email, tenant.slug);
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/analytics')
            .set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveProperty('totalMembers');
        expect(res.body.data).toHaveProperty('activeComplaints');
    });
    it('blocks unauthenticated requests to /analytics', async () => {
        const res = await (0, supertest_1.default)(app_1.default).get('/api/analytics');
        expect(res.status).toBe(401);
    });
    it('allows SUPER_ADMIN to access platform analytics', async () => {
        const { tenant, admin } = await createSuperAdmin();
        const token = await loginAs(admin.email, tenant.slug);
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/analytics/super')
            .set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveProperty('totalTenants');
        expect(res.body.data).toHaveProperty('totalUsers');
    });
    it('blocks non-SUPER_ADMIN from /analytics/super', async () => {
        const { tenant, manager } = await (0, helpers_1.createTenantWithUsers)('analytics-rbac');
        const token = await loginAs(manager.email, tenant.slug);
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/analytics/super')
            .set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(403);
    });
});
//# sourceMappingURL=analytics.test.js.map