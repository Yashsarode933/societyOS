import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';

const loginAs = async (email: string, tenantSlug: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: testPassword, tenantSlug });
  return res.body.data.accessToken as string;
};

jest.mock('../config/cloudinary', () => ({
  uploader: {
    upload_stream: jest.fn().mockImplementation((_opts: unknown, cb: (err: unknown, result: { secure_url: string; public_id: string }) => void) => {
      const stream = require('stream').PassThrough();
      process.nextTick(() => cb(null, { secure_url: 'https://mock.cloudinary.com/test.jpg', public_id: 'test/123' }));
      return stream;
    }),
  },
}));

describe('Uploads API', () => {
  it('allows authenticated user to upload images (no role gate)', async () => {
    const { tenant, resident } = await createTenantWithUsers('uploads-resident');
    const token = await loginAs(resident.email, tenant.slug);

    const res = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.from('fake-image-data'), 'test.jpg');

    expect(res.status).toBe(201);
    expect(res.body.data.urls).toBeDefined();
  });

  it('allows manager to upload images', async () => {
    const { tenant, manager } = await createTenantWithUsers('uploads-manager');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.from('fake-image-data'), 'test.jpg');

    expect(res.status).toBe(201);
    expect(res.body.data.urls).toBeDefined();
    expect(Array.isArray(res.body.data.urls)).toBe(true);
    expect(res.body.data.urls.length).toBe(1);
  });

  it('rejects non-image files', async () => {
    const { tenant, manager } = await createTenantWithUsers('uploads-type');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.from('not-an-image'), 'test.txt');

    expect(res.status).toBe(400);
  });

  it('handles multiple files', async () => {
    const { tenant, manager } = await createTenantWithUsers('uploads-multiple');
    const token = await loginAs(manager.email, tenant.slug);

    const res = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.from('fake-1'), 'test1.jpg')
      .attach('files', Buffer.from('fake-2'), 'test2.jpg');

    expect(res.status).toBe(201);
    expect(res.body.data.urls.length).toBe(2);
  });
});
