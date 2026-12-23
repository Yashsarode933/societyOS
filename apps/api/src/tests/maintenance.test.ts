import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Maintenance API', () => {
  it('allows resident to create a maintenance request', async () => {
    const { tenant, resident } = await createTenantWithUsers('maintenance-create');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Leaky faucet',
        description: 'Kitchen faucet dripping',
        category: 'PLUMBING',
        priority: 'HIGH',
        flatNumber: 'A-101',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Leaky faucet');
    expect(res.body.data.category).toBe('PLUMBING');
    expect(res.body.data.priority).toBe('HIGH');
    expect(res.body.data.status).toBe('OPEN');
    expect(res.body.data.raisedById).toBe(resident.id);
  });

  it('defaults category to OTHER and priority to MEDIUM', async () => {
    const { tenant, resident } = await createTenantWithUsers('maintenance-defaults');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Minor issue',
        description: 'Small crack in wall',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.category).toBe('OTHER');
    expect(res.body.data.priority).toBe('MEDIUM');
  });

  it('allows manager to update maintenance status', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-update');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Electrical issue',
        description: 'Flickering lights',
        category: 'ELECTRICAL',
      });

    const maintenanceId = created.body.data.id as string;

    const updated = await request(app)
      .patch(`/api/maintenance/${maintenanceId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'IN_PROGRESS', assignedToId: manager.id });

    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('IN_PROGRESS');
    expect(updated.body.data.assignedToId).toBe(manager.id);
  });

  it('allows manager to resolve maintenance request', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-resolve');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'HVAC problem',
        description: 'AC not cooling',
        category: 'HVAC',
      });

    const maintenanceId = created.body.data.id as string;

    const resolved = await request(app)
      .patch(`/api/maintenance/${maintenanceId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'RESOLVED' });

    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe('RESOLVED');
    expect(typeof resolved.body.data.resolvedAt).toBe('string');
    expect(Number.isNaN(Date.parse(resolved.body.data.resolvedAt))).toBe(false);
  });

  it('allows manager to reject maintenance request with reason', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-reject');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Invalid request',
        description: 'Not a real issue',
      });

    const maintenanceId = created.body.data.id as string;

    const rejected = await request(app)
      .patch(`/api/maintenance/${maintenanceId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'REJECTED', rejectReason: 'Duplicate request' });

    expect(rejected.status).toBe(200);
    expect(rejected.body.data.status).toBe('REJECTED');
    expect(rejected.body.data.rejectReason).toBe('Duplicate request');
  });

  it('prevents resident from updating maintenance status', async () => {
    const { tenant, resident } = await createTenantWithUsers('maintenance-rbac-update');
    const token = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Resident request',
        description: 'Cannot update',
      });

    const maintenanceId = created.body.data.id as string;

    const update = await request(app)
      .patch(`/api/maintenance/${maintenanceId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS' });

    expect(update.status).toBe(403);
  });

  it('allows adding comments to maintenance request', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-comment');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Carpentry work',
        description: 'Door hinge broken',
        category: 'CARPENTRY',
      });

    const maintenanceId = created.body.data.id as string;

    const comment = await request(app)
      .post(`/api/maintenance/${maintenanceId}/comments`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ content: 'Will fix tomorrow' });

    expect(comment.status).toBe(201);
    expect(comment.body.data.content).toBe('Will fix tomorrow');
  });

  it('lists maintenance requests with filters', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-list');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Open request', description: 'Open', category: 'PLUMBING' });

    await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Another open', description: 'Open', category: 'ELECTRICAL' });

    const created3 = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'To resolve', description: 'Resolve me', category: 'HVAC' });

    const maintenanceId3 = created3.body.data.id as string;

    await request(app)
      .patch(`/api/maintenance/${maintenanceId3}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'RESOLVED' });

    // List all (manager)
    const listAll = await request(app)
      .get('/api/maintenance')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(listAll.status).toBe(200);
    expect(listAll.body.data.length).toBe(3);

    // Filter by status
    const openOnly = await request(app)
      .get('/api/maintenance?status=OPEN')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(openOnly.status).toBe(200);
    expect(openOnly.body.data.length).toBe(2);
    expect(openOnly.body.data.every((m: any) => m.status === 'OPEN')).toBe(true);

    // Filter by userId (resident sees only theirs)
    const ownOnly = await request(app)
      .get('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(ownOnly.status).toBe(200);
    expect(ownOnly.body.data.length).toBe(3);
  });

  it('filters by assignedToId', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-filter-assigned');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created1 = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Assigned to manager', description: 'Assigned', category: 'PLUMBING' });

    const created2 = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Unassigned', description: 'Unassigned', category: 'ELECTRICAL' });

    const maintenanceId1 = created1.body.data.id as string;

    await request(app)
      .patch(`/api/maintenance/${maintenanceId1}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'IN_PROGRESS', assignedToId: manager.id });

    const assigned = await request(app)
      .get(`/api/maintenance?assignedToId=${manager.id}`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(assigned.status).toBe(200);
    expect(assigned.body.data.length).toBe(1);
    expect(assigned.body.data[0].assignedToId).toBe(manager.id);
  });

  it('includes raisedBy and assignedTo in list results', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-list-details');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Detail check', description: 'Details', category: 'PAINTING' });

    const maintenanceId = created.body.data.id as string;

    await request(app)
      .patch(`/api/maintenance/${maintenanceId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'IN_PROGRESS', assignedToId: manager.id });

    const list = await request(app)
      .get('/api/maintenance')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(list.status).toBe(200);
    expect(list.body.data[0].raisedBy.id).toBe(resident.id);
    expect(list.body.data[0].assignedTo.id).toBe(manager.id);
  });

  it('logs audit entry on maintenance creation', async () => {
    const { tenant, resident } = await createTenantWithUsers('maintenance-audit-create');
    const token = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Audit create', description: 'Audit', category: 'PLUMBING' });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'Maintenance', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on maintenance status update', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-audit-update');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Audit update', description: 'Audit', category: 'ELECTRICAL' });

    const maintenanceId = created.body.data.id as string;

    await request(app)
      .patch(`/api/maintenance/${maintenanceId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'IN_PROGRESS' });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'Maintenance', action: 'UPDATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('validates title and description are required', async () => {
    const { tenant, resident } = await createTenantWithUsers('maintenance-validation');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Only title' });

    expect(res.status).toBe(400);
  });

  it('validates category enum', async () => {
    const { tenant, resident } = await createTenantWithUsers('maintenance-category-validation');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test', description: 'Test', category: 'INVALID_CATEGORY' });

    expect(res.status).toBe(400);
  });

  it('validates priority enum', async () => {
    const { tenant, resident } = await createTenantWithUsers('maintenance-priority-validation');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test', description: 'Test', priority: 'INVALID_PRIORITY' });

    expect(res.status).toBe(400);
  });

  it('validates status enum on update', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('maintenance-status-validation');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/maintenance')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Test', description: 'Test' });

    const maintenanceId = created.body.data.id as string;

    const res = await request(app)
      .patch(`/api/maintenance/${maintenanceId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'INVALID_STATUS' });

    expect(res.status).toBe(400);
  });
});