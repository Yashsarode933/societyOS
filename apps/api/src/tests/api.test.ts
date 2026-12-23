import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('API Module', () => {
  it('returns 404 for root /api (no root handler mounted)', async () => {
    const res = await request(app).get('/api');
    expect(res.status).toBe(404);
  });

  it('returns 404 for unknown routes under /api', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist');
    expect(res.status).toBe(404);
  });

  it('has health endpoints working', async () => {
    const res = await request(app).get('/api/health');
    // May be 200 (ok) or 503 (degraded) depending on DB/Redis, but not 404
    expect([200, 503]).toContain(res.status);
  });

  it('has auth routes mounted', async () => {
    const { tenant, resident } = await createTenantWithUsers('api-auth');
    const res = await request(app).post('/api/auth/login').send({ email: resident.email, password: testPassword, tenantSlug: tenant.slug });
    expect(res.status).toBe(200);
    expect(typeof res.body.data.accessToken).toBe('string');
  });
});
