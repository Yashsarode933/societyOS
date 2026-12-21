import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Webhooks API', () => {
  it('blocks resident from creating webhooks', async () => {
    const { tenant, resident } = await createTenantWithUsers('webhooks-resident-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        url: 'https://example.com/webhook',
        events: ['PAYMENT_COMPLETED'],
        secret: 'test-secret',
      });

    expect(res.status).toBe(403);
  });

  it('allows manager to create webhook', async () => {
    const { tenant, manager } = await createTenantWithUsers('webhooks-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        url: 'https://example.com/webhook',
        events: ['PAYMENT_COMPLETED'],
        secret: 'test-secret',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.url).toBe('https://example.com/webhook');
    expect(res.body.data.events).toContain('PAYMENT_COMPLETED');
  });

  it('validates webhook URL format', async () => {
    const { tenant, manager } = await createTenantWithUsers('webhooks-validation');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        url: 'not-a-url',
        events: ['PAYMENT_COMPLETED'],
        secret: 'test-secret',
      });

    expect(res.status).toBe(400);
  });

  it('requires at least one event', async () => {
    const { tenant, manager } = await createTenantWithUsers('webhooks-events');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        url: 'https://example.com/webhook',
        events: [],
        secret: 'test-secret',
      });

    expect(res.status).toBe(400);
  });

  it('lists webhooks', async () => {
    const { tenant, manager } = await createTenantWithUsers('webhooks-list');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .get('/api/webhooks')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('gets webhook deliveries', async () => {
    const { tenant, manager } = await createTenantWithUsers('webhooks-deliveries');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .get('/api/webhooks/deliveries')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
  });
});
