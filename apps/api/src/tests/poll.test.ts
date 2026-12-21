import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Poll API', () => {
  it('allows manager to create a poll with options', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Best community event?',
        description: 'Vote for your preferred event',
        options: ['BBQ Party', 'Movie Night', 'Sports Day'],
        expiresAt: '2030-12-31T23:59:59Z',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Best community event?');
    expect(res.body.data.options.length).toBe(3);
  });

  it('prevents resident from creating a poll', async () => {
    const { tenant, resident } = await createTenantWithUsers('poll-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Unauthorized poll',
        options: ['A', 'B'],
      });

    expect(res.status).toBe(403);
  });

  it('allows resident to vote on a poll', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-vote');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Community garden?',
        options: ['Yes', 'No'],
      });

    const pollId = created.body.data.id as string;
    const optionId = created.body.data.options[0].id as string;

    const vote = await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId });

    expect(vote.status).toBe(201);
    expect(vote.body.data.optionId).toBe(optionId);
  });

  it('allows resident to change their vote', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-change-vote');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Pet policy?',
        options: ['Allow pets', 'No pets', 'Restricted'],
      });

    const pollId = created.body.data.id as string;
    const option1 = created.body.data.options[0].id as string;
    const option2 = created.body.data.options[1].id as string;

    await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId: option1 });

    const changeVote = await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId: option2 });

    expect(changeVote.status).toBe(201);
    expect(changeVote.body.data.optionId).toBe(option2);
  });

  it('prevents voting on inactive poll', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-inactive');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Inactive poll',
        options: ['A', 'B'],
        isActive: false,
      });

    const pollId = created.body.data.id as string;
    const optionId = created.body.data.options[0].id as string;

    // First deactivate the poll
    await request(app)
      .patch(`/api/polls/${pollId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ isActive: false });

    const vote = await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId });

    expect(vote.status).toBe(400);
    expect(vote.body.message).toContain('not active');
  });

  it('allows manager to update poll status', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-update');
    const token = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Poll to deactivate',
        options: ['A', 'B'],
      });

    const pollId = created.body.data.id as string;

    const updated = await request(app)
      .patch(`/api/polls/${pollId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });

    expect(updated.status).toBe(200);
    expect(updated.body.data.isActive).toBe(false);
  });

  it('allows manager to delete poll', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-delete');
    const token = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Poll to delete',
        options: ['A', 'B'],
      });

    const pollId = created.body.data.id as string;

    const deleted = await request(app)
      .delete(`/api/polls/${pollId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleted.status).toBe(200);

    const getDeleted = await request(app)
      .get(`/api/polls/${pollId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getDeleted.status).toBe(404);
  });

  it('lists polls with user vote information', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-list');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Poll 1',
        options: ['A', 'B'],
      });

    await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Poll 2',
        options: ['C', 'D'],
      });

    const list = await request(app)
      .get('/api/polls')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(2);
    expect(list.body.data[0]).toHaveProperty('userVote');
  });

  it('logs audit entry on poll creation', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-audit');
    const token = await loginAs(manager.email, tenant.slug);

    await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Audit test poll',
        options: ['X', 'Y'],
      });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'Poll', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on vote', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-vote-audit');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Vote audit poll',
        options: ['X', 'Y'],
      });

    const pollId = created.body.data.id as string;
    const optionId = created.body.data.options[0].id as string;

    await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'PollVote', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('validates at least 2 options required', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-validation');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Invalid poll',
        options: ['Only one'],
      });

    expect(res.status).toBe(400);
  });

  it('validates optionId is valid UUID', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-option-validation');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Valid poll',
        options: ['A', 'B'],
      });

    const pollId = created.body.data.id as string;

    const vote = await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId: 'not-a-uuid' });

    expect(vote.status).toBe(400);
  });
});