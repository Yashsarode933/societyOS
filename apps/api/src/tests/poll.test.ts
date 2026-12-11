import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Poll API', () => {
  it('allows manager to create a poll', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Community Event',
        description: 'Should we have a summer party?',
        options: ['Yes', 'No', 'Maybe'],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Community Event');
    expect(res.body.data.options).toHaveLength(3);
    expect(res.body.data.isActive).toBe(true);
  });

  it('rejects resident from creating poll', async () => {
    const { tenant, resident } = await createTenantWithUsers('poll-create-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test Poll',
        options: ['A', 'B'],
      });

    expect(res.status).toBe(403);
  });

  it('allows resident to vote on a poll', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-vote');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const pollRes = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Best Day',
        options: ['Saturday', 'Sunday'],
      });

    const pollId = pollRes.body.data.id;
    const optionId = pollRes.body.data.options[0].id;

    const voteRes = await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId });

    expect(voteRes.status).toBe(201);
    expect(voteRes.body.data.optionId).toBe(optionId);
  });

  it('allows resident to change their vote', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-vote-change');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const pollRes = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Color',
        options: ['Red', 'Blue'],
      });

    const pollId = pollRes.body.data.id;
    const option1 = pollRes.body.data.options[0].id;
    const option2 = pollRes.body.data.options[1].id;

    // First vote
    await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId: option1 });

    // Change vote
    const changeRes = await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId: option2 });

    expect(changeRes.status).toBe(201);
    expect(changeRes.body.data.optionId).toBe(option2);
  });

  it('lists polls with user vote info', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-list');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ title: 'Poll 1', options: ['A', 'B'] });

    const poll2 = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ title: 'Poll 2', options: ['X', 'Y'] });

    const pollId = poll2.body.data.id;
    const optionId = poll2.body.data.options[0].id;

    await request(app)
      .post(`/api/polls/${pollId}/vote`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ optionId });

    const listRes = await request(app)
      .get('/api/polls')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(2);
    const votedPoll = listRes.body.data.find((p: any) => p.id === pollId);
    expect(votedPoll.userVote).toBe(optionId);
  });

  it('filters polls by active status', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-filter');
    const token = await loginAs(manager.email, tenant.slug);

    const activePoll = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Active Poll', options: ['A', 'B'] });

    const inactivePoll = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Inactive Poll', options: ['X', 'Y'] });

    // Deactivate one poll
    await request(app)
      .patch(`/api/polls/${inactivePoll.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });

    const res = await request(app)
      .get('/api/polls?isActive=true')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.every((p: any) => p.isActive === true)).toBe(true);
  });

  it('allows manager to update poll', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-update');
    const token = await loginAs(manager.email, tenant.slug);

    const pollRes = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Original', options: ['A', 'B'] });

    const updateRes = await request(app)
      .patch(`/api/polls/${pollRes.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.isActive).toBe(false);
  });

  it('allows manager to delete poll', async () => {
    const { tenant, manager } = await createTenantWithUsers('poll-delete');
    const token = await loginAs(manager.email, tenant.slug);

    const pollRes = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'To Delete', options: ['A', 'B'] });

    const del = await request(app)
      .delete(`/api/polls/${pollRes.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(del.status).toBe(200);

    const deleted = await prisma.poll.findUnique({ where: { id: pollRes.body.data.id } });
    expect(deleted).toBeNull();
  });

  it('rejects resident from deleting poll', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('poll-del-rbac');
    const managerToken = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    const pollRes = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ title: 'Protected', options: ['A', 'B'] });

    const del = await request(app)
      .delete(`/api/polls/${pollRes.body.data.id}`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(del.status).toBe(403);
  });
});