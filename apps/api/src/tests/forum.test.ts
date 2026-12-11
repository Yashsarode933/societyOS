import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Forum API', () => {
  it('allows manager to create a post', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('forum-create');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Welcome!',
        content: 'Hello everyone, welcome to our forum.',
        category: 'GENERAL',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Welcome!');
    expect(res.body.data.content).toBe('Hello everyone, welcome to our forum.');
    expect(res.body.data.category).toBe('GENERAL');
    expect(res.body.data.authorId).toBeDefined();
  });

  it('rejects resident from creating a post', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-create-rbac');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test Post',
        content: 'Just testing.',
      });

    expect(res.status).toBe(403);
  });

  it('allows resident to create a reply', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('forum-reply');
    const token = await loginAs(resident.email, tenant.slug);

    // First create a post
    const postRes = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Discussion Topic',
        content: 'Let\'s discuss something.',
        category: 'GENERAL',
      });

    const postId = postRes.body.data.id;

    const replyRes = await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        content: 'Great point!',
      });

    expect(replyRes.status).toBe(201);
    expect(replyRes.body.data.content).toBe('Great point!');
  });

  it('allows manager to delete a post', async () => {
    const { tenant, manager } = await createTenantWithUsers('forum-delete');
    const token = await loginAs(manager.email, tenant.slug);

    const postRes = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Delete Me',
        content: 'This will be deleted.',
        category: 'GENERAL',
      });

    const postId = postRes.body.data.id;

    const del = await request(app)
      .delete(`/api/forum/${postId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(del.status).toBe(200);

    const deleted = await prisma.forumPost.findUnique({ where: { id: postId } });
    expect(deleted).toBeNull();
  });

  it('allows manager to delete a reply', async () => {
    const { tenant, manager, resident } = await createTenantWithUsers('forum-reply-delete');
    const token = await loginAs(manager.email, tenant.slug);
    const residentToken = await loginAs(resident.email, tenant.slug);

    // First create a post
    const postRes = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Reply Test',
        content: 'Replying.',
        category: 'GENERAL',
      });

    const postId = postRes.body.data.id;

    const replyRes = await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        content: 'A reply from resident.',
      });

    // Now delete the reply (as manager)
    const delReply = await request(app)
      .delete(`/api/forum/replies/${replyRes.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(delReply.status).toBe(200);

    const deleted = await prisma.forumReply.findUnique({ where: { id: replyRes.body.data.id } });
    expect(deleted).toBeNull();
  });
});