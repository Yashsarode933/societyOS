import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Parking API', () => {
  it('allows manager to create a parking slot', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('parking-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/parking')
      .set('Authorization', `Bearer ${token}`)
      .send({ slotNumber: 'S-101', type: 'RESIDENT' });

    expect(res.status).toBe(201);
    expect(res.body.data.slotNumber).toBe('S-101');
    expect(res.body.data.type).toBe('RESIDENT');
    expect(res.body.data.isOccupied).toBe(false);
  });

  it('rejects resident from creating a parking slot', async () => {
    const { tenant, resident } = await createTenantWithUsers('parking-create-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/parking')
      .set('Authorization', `Bearer ${token}`)
      .send({ slotNumber: 'S-102', type: 'RESIDENT' });

    expect(res.status).toBe(403);
  });

  it('allows resident to view parking slots', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('parking-view');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    // Manager creates a slot
    await request(app)
      .post('/api/parking')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ slotNumber: 'S-101', type: 'RESIDENT' });

    const res = await request(app)
      .get('/api/parking')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('allows manager to assign a parking slot', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('parking-assign');
    const token = await loginAs(manager.email, tenant.slug);

    // First create a slot
    const slotRes = await request(app)
      .post('/api/parking')
      .set('Authorization', `Bearer ${token}`)
      .send({ slotNumber: 'S-101', type: 'RESIDENT' });

    const slotId = slotRes.body.data.id;

    // Then assign a vehicle
    const assignRes = await request(app)
      .post('/api/parking/assign')
      .set('Authorization', `Bearer ${token}`)
      .send({
        slotId,
        vehicleMake: 'Toyota',
        vehicleModel: 'Corolla',
        vehicleNumber: 'ABC-123',
      });

    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.vehicleNumber).toBe('ABC-123');
  });

  it('allows resident to release a parking slot', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('parking-release');
    const token = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    // Create and assign slot
    await request(app)
      .post('/api/parking')
      .set('Authorization', `Bearer ${token}`)
      .send({ slotNumber: 'S-101', type: 'RESIDENT' });

    const assignRes = await request(app)
      .post('/api/parking/assign')
      .set('Authorization', `Bearer ${token}`)
      .send({
        slotId: '1', // Assuming first slot
        vehicleNumber: 'ABC-123',
      });

    const slotId = assignRes.body.data.id;

    const releaseRes = await request(app)
      .post('/api/parking/release')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ slotId });

    expect(releaseRes.status).toBe(200);
    expect(releaseRes.body.data.vehicleNumber).toBe(null);
  });
});