import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Notifications API', () => {
  it('creates a notification when complaint is raised and manager can see it', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('notif-create');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Broken elevator', description: 'Not working', category: 'Maintenance' });

    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect((res.body.data as unknown[]).length).toBeGreaterThan(0);
  });

  it('marks all notifications as read', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('notif-read');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    // Create some notifications via a complaint
    await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Leak', description: 'Water leak', category: 'Plumbing' });

    // Confirm unread exist
    const before = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${managerToken}`);

    const unreadBefore = await prisma.notification.count({
      where: { userId: manager.id, tenantId: tenant.id, isRead: false },
    });
    expect(unreadBefore).toBeGreaterThan(0);

    // Mark all read
    const markRes = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(markRes.status).toBe(200);

    const unreadAfter = await prisma.notification.count({
      where: { userId: manager.id, tenantId: tenant.id, isRead: false },
    });
    expect(unreadAfter).toBe(0);

    // Suppress unused variable warning
    void before;
  });

  it('paginates notifications correctly', async () => {
    const { tenant, manager } = await createTenantWithUsers('notif-page');
    const managerToken = await loginAs(manager.email, tenant.slug);

    // Seed 3 notifications directly
    await prisma.notification.createMany({
      data: Array.from({ length: 3 }, (_, i) => ({
        userId: manager.id,
        tenantId: tenant.id,
        type: 'SYSTEM' as const,
        title: `Notice ${i}`,
        message: `Message ${i}`,
      })),
    });

    const res = await request(app)
      .get('/api/notifications?page=1&limit=2')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect((res.body.data as unknown[]).length).toBe(2);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(3);
  });

  it('does not expose another tenant member notifications', async () => {
    const societyA = await createTenantWithUsers('notif-iso-a');
    const societyB = await createTenantWithUsers('notif-iso-b');
    const tokenB = await loginAs(societyB.manager.email, societyB.tenant.slug);

    // Create a notification for society A's manager directly
    await prisma.notification.create({
      data: {
        userId: societyA.manager.id,
        tenantId: societyA.tenant.id,
        type: 'SYSTEM',
        title: 'Private',
        message: 'Only for A',
      },
    });

    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(200);
    const ids = (res.body.data as Array<{ userId: string }>).map((n) => n.userId);
    expect(ids).not.toContain(societyA.manager.id);
  });
});
