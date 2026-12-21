import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

describe('Forum API', () => {
  it('allows resident to create a forum post', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-create');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Community event idea',
        content: 'Let\'s organize a weekend market',
        category: 'SUGGESTION',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Community event idea');
    expect(res.body.data.category).toBe('SUGGESTION');
  });

  it('defaults category to GENERAL when not provided', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-default-category');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'No category post',
        content: 'This should be GENERAL',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.category).toBe('GENERAL');
  });

  it('allows resident to create a reply to a post', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('forum-reply');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Reply test post',
        content: 'Original content',
      });

    const postId = created.body.data.id as string;

    const reply = await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ content: 'This is a reply' });

    expect(reply.status).toBe(201);
    expect(reply.body.data.content).toBe('This is a reply');
    expect(reply.body.data.postId).toBe(postId);
  });

  it('allows manager to delete a post', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('forum-delete-post');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Post to delete',
        content: 'Will be deleted',
      });

    const postId = created.body.data.id as string;

    const deleted = await request(app)
      .delete(`/api/forum/${postId}`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(deleted.status).toBe(200);

    const getDeleted = await request(app)
      .get(`/api/forum/${postId}`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(getDeleted.status).toBe(404);
  });

  it('allows manager to delete a reply', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('forum-delete-reply');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        title: 'Post for reply deletion',
        content: 'Content',
      });

    const postId = created.body.data.id as string;

    const replyRes = await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ content: 'Reply to delete' });

    const replyId = replyRes.body.data.id as string;

    const deleted = await request(app)
      .delete(`/api/forum/replies/${replyId}`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(deleted.status).toBe(200);

    const getPost = await request(app)
      .get(`/api/forum/${postId}`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(getPost.body.data.replies.length).toBe(0);
  });

  it('prevents resident from deleting posts', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-rbac-delete');
    const token = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Resident post',
        content: 'Cannot delete this',
      });

    const postId = created.body.data.id as string;

    const deleted = await request(app)
      .delete(`/api/forum/${postId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleted.status).toBe(403);
  });

  it('lists posts with pagination', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-list');
    const token = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Post 1', content: 'Content 1' });

    await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Post 2', content: 'Content 2' });

    const list = await request(app)
      .get('/api/forum?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(2);
    expect(list.body.meta.totalPages).toBe(1);
  });

  it('filters posts by category', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-filter');
    const token = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Help post', content: 'Need help', category: 'HELP' });

    await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'General post', content: 'General content', category: 'GENERAL' });

    const filtered = await request(app)
      .get('/api/forum?category=HELP')
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data.length).toBe(1);
    expect(filtered.body.data[0].category).toBe('HELP');
  });

  it('includes replies when requested', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('forum-include-replies');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Post with replies', content: 'Content' });

    const postId = created.body.data.id as string;

    await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ content: 'Reply 1' });

    await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ content: 'Reply 2' });

    const withReplies = await request(app)
      .get(`/api/forum?includeReplies=true`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(withReplies.status).toBe(200);
    expect(withReplies.body.data[0].replies.length).toBe(2);
  });

  it('gets single post with all replies', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('forum-get-single');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Single post', content: 'Content' });

    const postId = created.body.data.id as string;

    await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ content: 'First reply' });

    const getPost = await request(app)
      .get(`/api/forum/${postId}`)
      .set('Authorization', `Bearer ${residentToken}`);

    expect(getPost.status).toBe(200);
    expect(getPost.body.data.replies.length).toBe(1);
  });

  it('logs audit entry on post creation', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-audit-post');
    const token = await loginAs(resident.email, tenant.slug);

    await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Audit post', content: 'Audit content' });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'ForumPost', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on reply creation', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('forum-audit-reply');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Reply audit post', content: 'Content' });

    const postId = created.body.data.id as string;

    await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ content: 'Audit reply' });

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'ForumReply', action: 'CREATE' },
    });
    expect(audit).not.toBeNull();
  });

  it('logs audit entry on post deletion', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('forum-audit-delete');
    const residentToken = await loginAs(resident.email, tenant.slug);
    const managerToken = await loginAs(manager.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ title: 'Delete audit post', content: 'Content' });

    const postId = created.body.data.id as string;

    await request(app)
      .delete(`/api/forum/${postId}`)
      .set('Authorization', `Bearer ${managerToken}`);

    const audit = await prisma.auditLog.findFirst({
      where: { tenantId: tenant.id, entity: 'ForumPost', action: 'DELETE' },
    });
    expect(audit).not.toBeNull();
  });

  it('validates title and content are required', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-validation');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Only title' });

    expect(res.status).toBe(400);
  });

  it('validates reply content is required', async () => {
    const { tenant, resident } = await createTenantWithUsers('forum-reply-validation');
    const token = await loginAs(resident.email, tenant.slug);

    const created = await request(app)
      .post('/api/forum')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Post', content: 'Content' });

    const postId = created.body.data.id as string;

    const res = await request(app)
      .post(`/api/forum/${postId}/replies`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: '' });

    expect(res.status).toBe(400);
  });
});