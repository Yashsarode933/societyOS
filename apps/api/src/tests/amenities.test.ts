import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Amenities API', () => {
  it('allows manager to create an amenity', async () => {
    const { tenant, manager } = await createTenantWithUsers('amenity-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Swimming Pool', description: 'Outdoor pool', capacity: 20, pricePerHour: 100 });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Swimming Pool');
  });

  it('prevents resident from creating an amenity', async () => {
    const { tenant, resident } = await createTenantWithUsers('amenity-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Gym', capacity: 10 });

    expect(res.status).toBe(403);
  });

  it('books an amenity and prevents conflicting booking', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('amenity-book');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    // Create amenity
    const amenityRes = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Hall', capacity: 50 });

    const amenityId = amenityRes.body.data.id as string;
    const date = '2030-06-15';

    // First booking succeeds
    const book1 = await request(app)
      .post('/api/amenities/book')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ amenityId, date, startTime: '10:00', endTime: '12:00' });

    expect(book1.status).toBe(201);

    // Overlapping booking fails
    const book2 = await request(app)
      .post('/api/amenities/book')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ amenityId, date, startTime: '11:00', endTime: '13:00' });

    expect(book2.status).toBe(409);
  });

  it('rejects bookings shorter than 1 hour', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('amenity-min');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const amenityRes = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'Study Room',
        capacity: 8,
        openTime: '08:00',
        closeTime: '22:00',
        pricePerHour: 200,
      });

    const amenityId = amenityRes.body.data.id as string;

    const shortBooking = await request(app)
      .post('/api/amenities/book')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ amenityId, date: '2030-09-01', startTime: '13:30', endTime: '14:00' });

    expect(shortBooking.status).toBe(400);

    const validBooking = await request(app)
      .post('/api/amenities/book')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ amenityId, date: '2030-09-01', startTime: '13:30', endTime: '14:30' });

    expect(validBooking.status).toBe(201);
    expect(validBooking.body.data.totalAmount).toBeGreaterThan(0);
  });

  it('allows resident to cancel their own booking', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('amenity-cancel');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const amenityRes = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Yoga Room', capacity: 10 });

    const amenityId = amenityRes.body.data.id as string;

    const bookRes = await request(app)
      .post('/api/amenities/book')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ amenityId, date: '2030-07-20', startTime: '08:00', endTime: '09:00' });

    const bookingId = bookRes.body.data.id as string;

    const cancel = await request(app)
      .patch(`/api/amenities/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('CANCELLED');
  });

  it('logs an audit entry on booking creation', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('amenity-audit');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const amenityRes = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Tennis Court', capacity: 4 });

    const amenityId = amenityRes.body.data.id as string;

    await request(app)
      .post('/api/amenities/book')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ amenityId, date: '2030-08-10', startTime: '14:00', endTime: '16:00' });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'Booking', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('allows manager to update and deactivate an amenity', async () => {
    const { tenant, manager } = await createTenantWithUsers('amenity-update');
    const token = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/amenities')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Clubhouse', capacity: 30, pricePerHour: 500 });

    const amenityId = created.body.data.id as string;

    const updated = await request(app)
      .patch(`/api/amenities/${amenityId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Community Hall', pricePerHour: 600 });

    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('Community Hall');

    const deactivated = await request(app)
      .delete(`/api/amenities/${amenityId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.isActive).toBe(false);
  });
});
