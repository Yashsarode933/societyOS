import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Payment Plans API', () => {
  it('allows resident to create a payment plan request', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-create');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Maintenance dues installment',
        description: 'Split 6 months dues',
        totalAmount: 60000,
        totalInstallments: 6,
        dueDate: '2030-01-15T00:00:00Z',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Maintenance dues installment');
    expect(res.body.data.totalAmount).toBe(60000);
    expect(res.body.data.totalInstallments).toBe(6);
    expect(res.body.data.installmentAmount).toBe(10000);
    expect(res.body.data.status).toBe('PENDING');
  });

  it('calculates installment amount correctly', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-installment-calc');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test plan',
        totalAmount: 5000,
        totalInstallments: 5,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.installmentAmount).toBe(1000);
  });

  it('validates minimum 2 installments', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-min-installments');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Invalid plan',
        totalAmount: 1000,
        totalInstallments: 1,
      });

    expect(res.status).toBe(400);
  });

  it('validates positive total amount', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-positive-amount');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Invalid plan',
        totalAmount: -100,
        totalInstallments: 2,
      });

    expect(res.status).toBe(400);
  });

  it('allows manager to approve payment plan', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-approve');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Plan to approve',
        totalAmount: 12000,
        totalInstallments: 3,
      });

    const planId = created.body.data.id as string;
    expect(created.body.data.status).toBe('PENDING');

    const approved = await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('ACTIVE');
  });

  it('prevents approving non-pending plan', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-approve-invalid');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Plan to approve',
        totalAmount: 12000,
        totalInstallments: 3,
      });

    const planId = created.body.data.id as string;

    // First approve
    await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    // Try to approve again
    const secondApprove = await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(secondApprove.status).toBe(400);
    expect(secondApprove.body.message).toContain('not pending');
  });

  it('allows resident to pay installment', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-pay');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Payment plan',
        totalAmount: 30000,
        totalInstallments: 3,
      });

    const planId = created.body.data.id as string;

    // Approve first
    await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    // Pay first installment
    const pay1 = await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    expect(pay1.status).toBe(200);
    expect(pay1.body.data.paidInstallments).toBe(1);
    expect(pay1.body.data.status).toBe('ACTIVE');

    // Pay second installment
    const pay2 = await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    expect(pay2.status).toBe(200);
    expect(pay2.body.data.paidInstallments).toBe(2);

    // Pay third installment - should complete
    const pay3 = await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    expect(pay3.status).toBe(200);
    expect(pay3.body.data.paidInstallments).toBe(3);
    expect(pay3.body.data.status).toBe('COMPLETED');
  });

  it('prevents paying installment on non-active plan', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-pay-invalid');
    const token = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Pending plan',
        totalAmount: 10000,
        totalInstallments: 2,
      });

    const planId = created.body.data.id as string;

    const pay = await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${token}`)
      .send({ planId });

    expect(pay.status).toBe(400);
    expect(pay.body.message).toContain('not active');
  });

  it('prevents overpaying installments', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-overpay');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Completed plan',
        totalAmount: 2000,
        totalInstallments: 2,
      });

    const planId = created.body.data.id as string;

    await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    // Pay both installments
    await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    // Try to pay again - plan flipped to COMPLETED after final installment,
    // so the guard rejects it as not active
    const overpay = await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    expect(overpay.status).toBe(400);
    expect(overpay.body.message).toContain('not active');
  });

  it('allows manager to cancel payment plan', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-cancel');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Plan to cancel',
        totalAmount: 10000,
        totalInstallments: 2,
      });

    const planId = created.body.data.id as string;

    const cancelled = await request(app)
      .post(`/api/payment-plans/${planId}/cancel`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(cancelled.status).toBe(200);
    const plan = await prisma.paymentPlan.findUnique({ where: { id: planId } });
    expect(plan?.status).toBe('CANCELLED');
  });

  it('prevents cancelling completed plan', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-cancel-completed');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Completed plan',
        totalAmount: 2000,
        totalInstallments: 2,
      });

    const planId = created.body.data.id as string;

    await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    const cancel = await request(app)
      .post(`/api/payment-plans/${planId}/cancel`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(cancel.status).toBe(400);
    expect(cancel.body.message).toContain('already completed');
  });

  it('lists payment plans with filters', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-list');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    // Create multiple plans
    await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Pending plan 1', totalAmount: 1000, totalInstallments: 2 });

    await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Pending plan 2', totalAmount: 2000, totalInstallments: 2 });

    const created3 = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'To approve', totalAmount: 3000, totalInstallments: 3 });

    const planId3 = created3.body.data.id as string;

    await request(app)
      .post(`/api/payment-plans/${planId3}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    // List all (manager sees all)
    const listAll = await request(app)
      .get('/api/payment-plans')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(listAll.status).toBe(200);
    expect(listAll.body.data.length).toBe(3);

    // Filter by status
    const pendingOnly = await request(app)
      .get('/api/payment-plans?status=PENDING')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(pendingOnly.status).toBe(200);
    expect(pendingOnly.body.data.length).toBe(2);
    expect(pendingOnly.body.data.every((p: any) => p.status === 'PENDING')).toBe(true);
  });

  it('allows resident to see only their own plans', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-own');
    const residentToken = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'My plan', totalAmount: 1000, totalInstallments: 2 });

    const list = await request(app)
      .get('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(1);
    expect(list.body.data[0].title).toBe('My plan');
  });

  it('logs audit entry on plan creation', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-audit-create');
    const token = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Audit plan', totalAmount: 5000, totalInstallments: 5 });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'PaymentPlan', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on plan approval', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-audit-approve');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Approve audit', totalAmount: 5000, totalInstallments: 5 });

    const planId = created.body.data.id as string;

    await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'PaymentPlan', action: 'APPROVE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on installment payment', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-audit-pay');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Pay audit', totalAmount: 2000, totalInstallments: 2 });

    const planId = created.body.data.id as string;

    await request(app)
      .post(`/api/payment-plans/${planId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ planId });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'PaymentPlan', action: 'PAY' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on plan cancellation', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('payment-plan-audit-cancel');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/payment-plans')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Cancel audit', totalAmount: 5000, totalInstallments: 5 });

    const planId = created.body.data.id as string;

    await request(app)
      .post(`/api/payment-plans/${planId}/cancel`)
      .set('Authorization', `Bearer ${managerToken}`);

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'PaymentPlan', action: 'CANCEL' },
    });
    expect(audit).not.toBeNull();
  });

  it('validates planId is valid UUID for payment', async () => {
    const { tenant, resident } = await createTenantWithUsers('payment-plan-pay-validation');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/payment-plans/pay')
      .set('Authorization', `Bearer ${token}`)
      .send({ planId: 'not-a-uuid' });

    expect(res.status).toBe(400);
  });
});