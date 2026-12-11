import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Security Patrol API', () => {
  it('allows manager to create a patrol record', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: manager.id,
        date: '2030-06-15',
        shift: 'DAY',
        route: 'Main Gate to Parking',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.guardId).toBe(manager.id);
    expect(res.body.data.shift).toBe('DAY');
    expect(res.body.data.status).toBe('SCHEDULED');
  });

  it('prevents resident from creating patrol', async () => {
    const { tenant, resident } = await createTenantWithUsers('patrol-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: resident.id, date: '2030-06-15' });

    expect(res.status).toBe(403);
  });

  it('validates guard exists in same tenant', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-guard');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: '00000000-0000-0000-0000-000000000000', date: '2030-06-15' });

    expect(res.status).toBe(404);
  });

  it('allows check-in and check-out updates', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-checkin');
    const token = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: manager.id, date: '2030-07-20', shift: 'NIGHT' });

    const patrolId = created.body.data.id as string;

    // Check-in
    const checkIn = await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS' });

    expect(checkIn.status).toBe(200);
    expect(checkIn.body.data.status).toBe('IN_PROGRESS');

    // Check-out
    const checkOut = await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    expect(checkOut.status).toBe(200);
    expect(checkOut.body.data.status).toBe('COMPLETED');
  });

  it('lists patrols with filtering', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-list');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: manager.id, date: '2030-08-01' });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: manager.id, date: '2030-08-02' });

    const res = await request(app)
      .get('/api/security-patrol?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.patrols.length).toBeGreaterThanOrEqual(2);
  });

  it('filters by status', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-filter');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: manager.id, date: '2030-09-01' });

    const res = await request(app)
      .get('/api/security-patrol?status=SCHEDULED')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.patrols.every((p: any) => p.status === 'SCHEDULED')).toBe(true);
  });

  it('gets patrol stats', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-stats');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: manager.id, date: '2030-10-01' });

    const res = await request(app)
      .get('/api/security-patrol/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBeGreaterThanOrEqual(1);
  });

  it('deletes patrol and logs audit', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-delete');
    const token = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: manager.id, date: '2030-11-01' });

    const patrolId = created.body.data.id as string;

    const del = await request(app)
      .delete(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(del.status).toBe(200);

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'SecurityPatrol', action: 'DELETE' },
    });
    expect(audit).not.toBeNull();
  });
});