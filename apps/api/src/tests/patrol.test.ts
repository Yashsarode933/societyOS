import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Security Patrol API', () => {
  it('allows manager to create a patrol schedule', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-create');
    const token = await loginAs(manager.email, tenant.slug);

    // First create a guard user (using RESIDENT role since GUARD doesn't exist)
    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Test',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: guard.id,
        date: '2030-06-15T00:00:00Z',
        shift: 'DAY',
        route: 'Block A, B, C',
        notes: 'Regular patrol',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.guardId).toBe(guard.id);
    expect(res.body.data.shift).toBe('DAY');
    expect(res.body.data.status).toBe('SCHEDULED');
  });

  it('defaults shift to DAY when not provided', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-default-shift');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Default',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: guard.id,
        date: '2030-06-16T00:00:00Z',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.shift).toBe('DAY');
  });

  it('prevents creating patrol for non-existent guard', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-invalid-guard');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '00000000-0000-0000-0000-000000000000',
        date: '2030-06-17T00:00:00Z',
      });

    expect(res.status).toBe(404);
    expect(res.body.message).toContain('Guard not found');
  });

  it('prevents resident from creating patrol', async () => {
    const { tenant, resident } = await createTenantWithUsers('patrol-rbac-create');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: '00000000-0000-0000-0000-000000000000',
        date: '2030-06-18T00:00:00Z',
      });

    expect(res.status).toBe(403);
  });

  it('allows manager to update patrol status to IN_PROGRESS (check-in)', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-checkin');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Checkin',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: guard.id,
        date: '2030-06-19T00:00:00Z',
        shift: 'DAY',
      });

    const patrolId = created.body.data.id as string;

    const updated = await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS', checkInAt: '2030-06-19T08:00:00Z' });

    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('IN_PROGRESS');
    expect(typeof updated.body.data.checkInAt).toBe('string');
    expect(new Date(updated.body.data.checkInAt).toISOString()).toBe('2030-06-19T08:00:00.000Z');
    expect(updated.body.data.checkOutAt).toBeNull();
  });

  it('allows manager to complete patrol (check-out)', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-checkout');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Checkout',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: guard.id,
        date: '2030-06-20T00:00:00Z',
        shift: 'NIGHT',
      });

    const patrolId = created.body.data.id as string;

    // First check in
    await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS', checkInAt: '2030-06-20T20:00:00Z' });

    // Then check out
    const updated = await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED', checkOutAt: '2030-06-21T04:00:00Z' });

    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('COMPLETED');
    expect(typeof updated.body.data.checkOutAt).toBe('string');
    expect(new Date(updated.body.data.checkOutAt).toISOString()).toBe('2030-06-21T04:00:00.000Z');
    expect(typeof updated.body.data.checkInAt).toBe('string');
    expect(new Date(updated.body.data.checkInAt).toISOString()).toBe('2030-06-20T20:00:00.000Z');
  });

  it('allows manager to mark patrol as MISSED', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-missed');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Missed',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: guard.id,
        date: '2030-06-21T00:00:00Z',
      });

    const patrolId = created.body.data.id as string;

    const updated = await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'MISSED' });

    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('MISSED');
  });

  it('allows manager to delete patrol', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-delete');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Delete',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({
        guardId: guard.id,
        date: '2030-06-22T00:00:00Z',
      });

    const patrolId = created.body.data.id as string;

    const deleted = await request(app)
      .delete(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleted.status).toBe(200);

    const getDeleted = await request(app)
      .get(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getDeleted.status).toBe(404);
  });

  it('lists patrols with filters', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-list');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'List',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-06-23T00:00:00Z', shift: 'DAY' });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-06-24T00:00:00Z', shift: 'NIGHT' });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-06-25T00:00:00Z', shift: 'WEEKEND' });

    const list = await request(app)
      .get('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`);

    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(3);
  });

  it('filters patrols by status', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-filter-status');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'FilterStatus',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created1 = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-06-26T00:00:00Z' });

    const patrolId1 = created1.body.data.id as string;

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-06-27T00:00:00Z' });

    await request(app)
      .patch(`/api/security-patrol/${patrolId1}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    const completed = await request(app)
      .get('/api/security-patrol?status=COMPLETED')
      .set('Authorization', `Bearer ${token}`);

    expect(completed.status).toBe(200);
    expect(completed.body.data.length).toBe(1);
    expect(completed.body.data[0].status).toBe('COMPLETED');
  });

  it('filters patrols by guard', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-filter-guard');
    const token = await loginAs(manager.email, tenant.slug);

    const guard1 = await prisma.user.create({
      data: {
        email: `guard1-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard1',
        lastName: 'Filter',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const guard2 = await prisma.user.create({
      data: {
        email: `guard2-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard2',
        lastName: 'Filter',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard1.id, date: '2030-06-28T00:00:00Z' });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard2.id, date: '2030-06-29T00:00:00Z' });

    const guard1Patrols = await request(app)
      .get(`/api/security-patrol?guardId=${guard1.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(guard1Patrols.status).toBe(200);
    expect(guard1Patrols.body.data.length).toBe(1);
    expect(guard1Patrols.body.data[0].guardId).toBe(guard1.id);
  });

  it('filters patrols by date', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-filter-date');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'FilterDate',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-06-30T00:00:00Z' });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-01T00:00:00Z' });

    const filtered = await request(app)
      .get('/api/security-patrol?date=2030-06-30')
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data.length).toBe(1);
  });

  it('gets patrol stats', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-stats');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Stats',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-02T00:00:00Z' });

    const created2 = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-03T00:00:00Z' });

    const patrolId2 = created2.body.data.id as string;

    await request(app)
      .patch(`/api/security-patrol/${patrolId2}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    const stats = await request(app)
      .get('/api/security-patrol/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(stats.status).toBe(200);
    expect(stats.body.data.total).toBe(2);
    expect(stats.body.data.statusCounts).toHaveProperty('SCHEDULED');
    expect(stats.body.data.statusCounts).toHaveProperty('COMPLETED');
    expect(stats.body.data.statusCounts).toHaveProperty('IN_PROGRESS');
    expect(stats.body.data.statusCounts).toHaveProperty('MISSED');
  });

  it('gets single patrol with guard details', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-get-single');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'Single',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-04T00:00:00Z', route: 'Block A' });

    const patrolId = created.body.data.id as string;

    const getSingle = await request(app)
      .get(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getSingle.status).toBe(200);
    expect(getSingle.body.data.guard).toBeDefined();
    expect(getSingle.body.data.guard.firstName).toBe('Guard');
    expect(getSingle.body.data.route).toBe('Block A');
  });

  it('logs audit entry on patrol creation', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-audit-create');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'AuditCreate',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-05T00:00:00Z' });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'SecurityPatrol', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on patrol update', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-audit-update');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'AuditUpdate',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-06T00:00:00Z' });

    const patrolId = created.body.data.id as string;

    await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'SecurityPatrol', action: 'UPDATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on patrol deletion', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-audit-delete');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'AuditDelete',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-07T00:00:00Z' });

    const patrolId = created.body.data.id as string;

    await request(app)
      .delete(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`);

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'SecurityPatrol', action: 'DELETE' },
    });
    expect(audit).not.toBeNull();
  });

  it('validates guardId is required', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-validation-guard');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2030-07-08T00:00:00Z' });

    expect(res.status).toBe(400);
  });

  it('validates date is required', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-validation-date');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'ValidationDate',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id });

    expect(res.status).toBe(400);
  });

  it('validates shift enum', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-validation-shift');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'ValidationShift',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const res = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-09T00:00:00Z', shift: 'INVALID_SHIFT' });

    expect(res.status).toBe(400);
  });

  it('validates status enum on update', async () => {
    const { tenant, manager } = await createTenantWithUsers('patrol-validation-status');
    const token = await loginAs(manager.email, tenant.slug);

    const guard = await prisma.user.create({
      data: {
        email: `guard-${Date.now()}@test.com`,
        password: await require('bcryptjs').hash(testPassword, 12),
        firstName: 'Guard',
        lastName: 'ValidationStatus',
        role: 'RESIDENT',
        tenantId: tenant.id,
        isEmailVerified: true,
      },
    });

    const created = await request(app)
      .post('/api/security-patrol')
      .set('Authorization', `Bearer ${token}`)
      .send({ guardId: guard.id, date: '2030-07-10T00:00:00Z' });

    const patrolId = created.body.data.id as string;

    const res = await request(app)
      .patch(`/api/security-patrol/${patrolId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'INVALID_STATUS' });

    expect(res.status).toBe(400);
  });
});