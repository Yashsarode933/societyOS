import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';
import { emitMock } from './jest.mocks';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({
    email,
    password: testPassword,
    tenantSlug,
  });
  return res.body.data.accessToken as string;
};

describe('Complaints API', () => {
  beforeEach(() => {
    emitMock.mockClear();
  });

  it('creates complaint, emits socket event, and notifies managers', async () => {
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
    expect(emitMock).toHaveBeenCalled();

    const managerNotifications = await prisma.notification.findMany({
      where: { userId: manager.id, tenantId: tenant.id },
    });
    expect(managerNotifications.length).toBeGreaterThan(0);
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
});
