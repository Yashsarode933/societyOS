import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Payment Plans API', () => {
  it('allows manager to create a payment plan', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('payment-plan-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Monthly Dues',
        description: 'Monthly maintenance payment plan',
        totalAmount: 5000,
        totalInstallments: 12,
        dueDate: '2025-01-15',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Monthly Dues');
    expect(res.body.data.totalAmount).toBe(5000);
    expect(res.body.data.totalInstallments).toBe(12);
    expect(res.body.data.status).toBe('PENDING');
  });

  it('rejects resident from creating a payment plan', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-create-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test Plan',
        totalAmount: 1000,
        totalInstallments: 6,
      });

    expect(res.status).toBe(403);
  });

  it('allows manager to approve a payment plan', async () => {
    const { tenant, manager } = await createTenantWithUsers('payment-plan-approve');
    const token = await loginAs(manager.email, tenant.slug);

    const planRes = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Plan To Approve',
        totalAmount: 3000,
        totalInstallments: 6,
      });

    const planId = planRes.body.data.id;

    const approveRes = await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${token}`);

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('ACTIVE');
  });

  it('allows manager to pay an installment', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('payment-plan-pay');
    const token = await loginAs(manager.email, tenant.slug);

    const planRes = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Pay Installment Plan',
        totalAmount: 2000,
        totalInstallments: 4,
      });

    const planId = planRes.body.data.id;

    const payRes = await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${token}`)
      .send({ planId });

    expect(payRes.status).toBe(200);
    expect(payRes.body.data.status).toBe('PARTIAL_PAID');
  });

  it('allows manager to cancel a payment plan', async () => {
    const { tenant, manager } = await createTenantWithUsers('payment-plan-cancel');
    const token = await loginAs(manager.email, tenant.slug);

    const planRes = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Plan To Cancel',
        totalAmount: 1500,
        totalInstallments: 3,
      });

    const planId = planRes.body.data.id;

    const cancelRes = await request(app)
      .post(`/api/payment-plans/${planId}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELLED');
  });

  it('allows manager to view all payment plans with filters', async () => {
    const { tenant, manager } = await createTenantWithUsers('payment-plan-list');
    const token = await loginAs(manager.email, tenant.slug);

    // Create two plans
    await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Plan A', totalAmount: 1000, totalInstallments: 2 });

    await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Plan B', totalAmount: 2000, totalInstallments: 4, status: 'ACTIVE' });

    const res = await request(app)
      .get('/api/payment-plans?status=ACTIVE')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    const activePlans = res.body.data.filter((p: any) => p.status === 'ACTIVE');
    expect(activePlans.length).toBeGreaterThanOrEqual(1);
  });
});