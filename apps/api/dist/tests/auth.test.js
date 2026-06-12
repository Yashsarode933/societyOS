"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../app"));
const helpers_1 = require("./helpers");
describe('Auth API', () => {
    it('registers with valid data', async () => {
        const { tenant } = await (0, helpers_1.createTenantWithUsers)('register-ok');
        const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/register').send({
            email: 'newuser@test.com',
            password: 'ValidPass@123',
            firstName: 'New',
            lastName: 'User',
            tenantSlug: tenant.slug,
            flatNumber: 'B-202',
        });
        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.userId).toBeDefined();
    });
    it('returns 409 for duplicate email in same tenant', async () => {
        const { tenant, resident } = await (0, helpers_1.createTenantWithUsers)('dup-email');
        const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/register').send({
            email: resident.email,
            password: 'ValidPass@123',
            firstName: 'Dup',
            lastName: 'User',
            tenantSlug: tenant.slug,
        });
        expect(res.status).toBe(409);
        expect(res.body.success).toBe(false);
    });
    it('logs in with valid credentials and sets refresh cookie', async () => {
        const { tenant, resident } = await (0, helpers_1.createTenantWithUsers)('login-ok');
        const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/login').send({
            email: resident.email,
            password: helpers_1.testPassword,
            tenantSlug: tenant.slug,
        });
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.accessToken).toBeDefined();
        const setCookie = res.headers['set-cookie'];
        const cookieHeader = Array.isArray(setCookie) ? setCookie.join(';') : setCookie ?? '';
        expect(cookieHeader).toContain('refreshToken=');
    });
    it('returns 401 for wrong password', async () => {
        const { tenant, resident } = await (0, helpers_1.createTenantWithUsers)('login-bad');
        const res = await (0, supertest_1.default)(app_1.default).post('/api/auth/login').send({
            email: resident.email,
            password: 'WrongPass@123',
            tenantSlug: tenant.slug,
        });
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
    });
    it('refreshes access token using refresh cookie', async () => {
        const { tenant, resident } = await (0, helpers_1.createTenantWithUsers)('refresh-ok');
        const agent = supertest_1.default.agent(app_1.default);
        const login = await agent.post('/api/auth/login').send({
            email: resident.email,
            password: helpers_1.testPassword,
            tenantSlug: tenant.slug,
        });
        const refresh = await agent.post('/api/auth/refresh').send({});
        expect(login.status).toBe(200);
        expect(refresh.status).toBe(200);
        expect(refresh.body.data.accessToken).toBeDefined();
    });
    it('returns 401 for /auth/me with expired token', async () => {
        const { resident } = await (0, helpers_1.createTenantWithUsers)('me-expired');
        const expiredToken = jsonwebtoken_1.default.sign({
            id: resident.id,
            email: resident.email,
            role: resident.role,
            tenantId: resident.tenantId,
        }, process.env.JWT_SECRET || 'your-super-secret-jwt-key-min-32-chars', { expiresIn: '-1s' });
        const res = await (0, supertest_1.default)(app_1.default)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${expiredToken}`);
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
    });
});
//# sourceMappingURL=auth.test.js.map