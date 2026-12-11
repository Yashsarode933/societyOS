import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Security Patrol API', () => {
  it('allows manager to create a patrol', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('patrol-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '1',
        date: '2025-01-15T09:00:00Z',
        shift: 'DAY',
        route: 'Ground floor',
        notes: 'Initial patrol',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.guardId).toBe('1');
    expect(res.body.data.status).toBe('SCHEDULED');
    expect(res.body.data.shift).toBe('DAY');
  });

  it('rejects resident from creating a patrol', async () => {
    const { tenant, resident } = await createTenantWithUsers('patrol-create-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '1',
        date: '2025-01-15T09:00:00Z',
      });

    expect(res.status).toBe(403);
  });

  it('allows manager to view all patrols', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('patrol-view');
    const token = await loginAs(manager.email, tenant.slug);

    // Create two patrols
    await request(app)
      .post('/api/patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '1',
        date: '2025-01-15T09:00:00Z',
        shift: 'DAY',
      });

    await request(app)
      .post('/api/patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '2',
        date: '2025-01-16T10:00:00Z',
        shift: 'NIGHT',
        route: 'Upper floor',
      });

    const listRes = await request(app)
      .get('/api/patrol')
      .set('Authorization', `Bearer ${token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it('allows manager to update a patrol', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-update');
    const token = await loginAs(manager.email, tenant.slug);

    const createRes = await request(app)
      .post('/api/patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '1',
        date: '2025-01-15T09:00:00Z',
        shift: 'DAY',
      });

    const patrolId = createRes.body.data.id;

    const updateRes = await request(app)
      .patch(`/api/patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS', checkInAt: '2025-01-15T09:30:00Z' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.status).toBe('IN_PROGRESS');
    expect(updateRes.body.data.checkInAt).toBeDefined();
  });

  it('allows manager to delete a patrol', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-delete');
    const token = await loginAs(manager.email, tenant.slug);

    const createRes = await request(app)
      .post('/api/patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '1',
        date: '2025-01-15T09:00:00Z',
      });

    const patrolId = createRes.body.data.id;

    const del = await request(app)
      .delete(`/api/patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(del.status).toBe(200);

    const deleted = await prisma.securityPatrol.findUnique({ where: { id: patrolId } });
    expect(deleted).toBeNull();
  });

  it('allows manager to view patrol stats', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-stats');
    const token = await loginAs(manager.email, tenant.slug);

    const statsRes = await request(app)
      .get('/api/patrol/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data).toBeDefined();
  });
});