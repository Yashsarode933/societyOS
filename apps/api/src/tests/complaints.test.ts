import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({
    email,
    password: testPassword,
    tenantSlug,
  });
  return res.body.data.accessToken as string;
};

describe('Complaints API', () => {
  it('creates complaint and notifies managers', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('complaint-create');

    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Water leakage',
        description: 'Leak in corridor near flat A-101',
        category: 'Plumbing',
        priority: 'HIGH',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    // Check that manager received a notification (which includes socket emit)
    const managerNotifications = await prisma.notification.findMany({
      where: { userId: manager.id, tenantId: tenant.id },
    });
    expect(managerNotifications.length).toBeGreaterThan(0);
    expect(managerNotifications[0].title).toBe('New complaint raised');
  });

  it('allows manager to update complaint status and notifies resident', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('complaint-update');

    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Broken lift',
        description: 'Lift not working since morning',
        category: 'Maintenance',
      });

    const updated = await request(app)
      .patch(`/api/complaints/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        status: 'IN_PROGRESS',
        comment: 'Technician assigned',
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('IN_PROGRESS');

    const residentNotification = await prisma.notification.findFirst({
      where: {
        userId: resident.id,
        tenantId: tenant.id,
        type: 'COMPLAINT_UPDATE',
      },
      orderBy: { createdAt: 'desc' },
    });
    expect(residentNotification).not.toBeNull();
  });

  it('blocks resident from updating complaint status', async () => {
    const { tenant, resident } = await createTenantWithUsers('complaint-rbac');

    const token = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Noise complaint',
        description: 'Loud music after 10 PM',
        category: 'Noise',
      });

    const update = await request(app)
      .patch(`/api/complaints/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'RESOLVED' });

    expect(update.status).toBe(403);
  });

  it('lists and adds complaint comments', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('complaint-comments');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Parking issue',
        description: 'Unauthorized vehicle in slot B2',
        category: 'Parking',
      });

    const complaintId = created.body.data.id as string;

    await request(app)
      .patch(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'IN_PROGRESS', comment: 'Security notified' });

    const list = await request(app)
      .get(`/api/complaints/${complaintId}/comments`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(1);

    const added = await request(app)
      .post(`/api/complaints/${complaintId}/comments`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ content: 'Vehicle is still there' });

    expect(added.status).toBe(201);

    const refreshed = await request(app)
      .get(`/api/complaints/${complaintId}/comments`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(refreshed.body.data.length).toBe(2);
  });
});
