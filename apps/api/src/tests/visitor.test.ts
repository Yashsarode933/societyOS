import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Visitor API', () => {
  it('allows resident to create a visitor', async () => {
    const { tenant, resident } = await createTenantWithUsers('visitor-create');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'John Doe',
        phone: '555-1234',
        purpose: 'GUEST',
        hostId: resident.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('John Doe');
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.purpose).toBe('GUEST');
  });

  it('limits resident visitor registration and listings to their own host ID', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('visitor-resident-scope');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const managerVisitor = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Manager Visitor', hostId: manager.id });
    expect(managerVisitor.status).toBe(201);

    const ownVisitor = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ name: 'Resident Visitor', hostId: resident.id });
    expect(ownVisitor.status).toBe(201);

    const mismatchedVisitor = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ name: 'Other Host Visitor', hostId: manager.id });
    expect(mismatchedVisitor.status).toBe(403);

    const residentVisitors = await request(app)
      .get(`/api/visitors?hostId=${manager.id}`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(residentVisitors.status).toBe(200);
    expect(residentVisitors.body.data.map((visitor: { id: string }) => visitor.id)).toEqual([
      ownVisitor.body.data.id,
    ]);
  });

  it('lists visitors with filtering', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('visitor-list');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Visitor 1', hostId: resident.id, purpose: 'DELIVERY' });

    await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Visitor 2', hostId: resident.id, purpose: 'GUEST' });

    const res = await request(app)
      .get('/api/visitors?page=1&limit=20')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it('allows manager to check-in visitor', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('visitor-checkin');
    const token = await loginAs(manager.email, tenant.slug);

    const visitorRes = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Delivery Person', hostId: resident.id, purpose: 'DELIVERY' });

    const visitorId = visitorRes.body.data.id as string;

    const checkIn = await request(app)
      .patch(`/api/visitors/${visitorId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CHECKED_IN' });

    expect(checkIn.status).toBe(200);
    expect(checkIn.body.data.status).toBe('CHECKED_IN');
    expect(checkIn.body.data.checkInAt).toBeDefined();
  });

  it('allows check-out', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('visitor-checkout');
    const token = await loginAs(manager.email, tenant.slug);

    const visitorRes = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Guest', hostId: resident.id });

    const visitorId = visitorRes.body.data.id as string;

    // Check in first
    await request(app)
      .patch(`/api/visitors/${visitorId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CHECKED_IN' });

    // Then check out
    const checkOut = await request(app)
      .patch(`/api/visitors/${visitorId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CHECKED_OUT' });

    expect(checkOut.status).toBe(200);
    expect(checkOut.body.data.status).toBe('CHECKED_OUT');
    expect(checkOut.body.data.checkOutAt).toBeDefined();
  });

  it('filters visitors by status', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('visitor-filter');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Pending Visitor', hostId: resident.id });

    const res = await request(app)
      .get('/api/visitors?status=PENDING')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.every((v: any) => v.status === 'PENDING')).toBe(true);
  });

  it('deletes visitor (managers only)', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('visitor-delete');
    const managerToken = await loginAs(manager.email, tenant.slug);

    const visitorRes = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'To Delete', hostId: resident.id });

    const visitorId = visitorRes.body.data.id as string;

    const del = await request(app)
      .delete(`/api/visitors/${visitorId}`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(del.status).toBe(200);

    const deleted = await prisma.visitor.findUnique({
      where: { id: visitorId },
    });
    expect(deleted).toBeNull();
  });

  it('rejects resident from deleting visitor', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('visitor-del-rbac');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const visitorRes = await request(app)
      .post('/api/visitors')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Protected', hostId: resident.id });

    const visitorId = visitorRes.body.data.id as string;

    const del = await request(app)
      .delete(`/api/visitors/${visitorId}`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(del.status).toBe(403);
  });
});