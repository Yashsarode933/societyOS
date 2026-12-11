import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Inventory API', () => {
  it('allows manager to create an inventory item', async () => {
    const { tenant, manager } = await createTenantWithUsers('inventory-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Pool Equipment', quantity: 10, location: 'Pool Area' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Pool Equipment');
    expect(res.body.data.quantity).toBe(10);
  });

  it('associates inventory with amenity', async () => {
    const { tenant, manager } = await createTenantWithUsers('inventory-amenity');
    const token = await loginAs(manager.email, tenant.slug);

    // Create amenity first
    const amenityRes = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Gym', capacity: 10 });

    const amenityId = amenityRes.body.data.id as string;

    // Create inventory item with amenity
    const invRes = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Treadmills', quantity: 5, amenityId });

    expect(invRes.status).toBe(201);
    expect(invRes.body.data.amenity?.name).toBe('Gym');
  });

  it('prevents resident from creating inventory', async () => {
    const { tenant, resident } = await createTenantWithUsers('inventory-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Chair', quantity: 20 });

    expect(res.status).toBe(403);
  });

  it('lists inventory with filtering and pagination', async () => {
    const { tenant, manager } = await createTenantWithUsers('inventory-list');
    const token = await loginAs(manager.email, tenant.slug);

    // Create multiple items
    await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Item 1', quantity: 5 });

    await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Item 2', quantity: 10 });

    const res = await request(app)
      .get('/api/inventory?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data.total).toBeGreaterThanOrEqual(2);
    expect(res.body.data.page).toBe(1);
  });

  it('filters by status', async () => {
    const { tenant, manager } = await createTenantWithUsers('inventory-filter');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Good Item', status: 'GOOD', quantity: 5 });

    const res = await request(app)
      .get('/api/inventory?status=GOOD')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.items.every((i: any) => i.status === 'GOOD')).toBe(true);
  });

  it('gets inventory stats', async () => {
    const { tenant, manager } = await createTenantWithUsers('inventory-stats');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Item A', status: 'GOOD', quantity: 5 });

    await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Item B', status: 'MAINTENANCE', quantity: 2 });

    const res = await request(app)
      .get('/api/inventory/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBeGreaterThanOrEqual(2);
    expect(res.body.data.statusCounts.GOOD).toBeGreaterThanOrEqual(1);
  });

  it('allows manager to update inventory', async () => {
    const { tenant, manager } = await createTenantWithUsers('inventory-update');
    const token = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Old Name', quantity: 5 });

    const itemId = created.body.data.id as string;

    const updated = await request(app)
      .patch(`/api/inventory/${itemId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Name', quantity: 10 });

    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('New Name');
    expect(updated.body.data.quantity).toBe(10);
  });

  it('logs audit on inventory creation', async () => {
    const { tenant, manager } = await createTenantWithUsers('inventory-audit');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Audited Item', quantity: 5 });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'FacilityInventory', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });
});