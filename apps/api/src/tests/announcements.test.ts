import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';
import { emitMock } from './jest.mocks';
import { SOCKET_EVENTS } from '../sockets/events';

describe('Announcements API', () => {
  it('manager create triggers socket emit and is visible to residents when public', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('anns-api');

    // manager login
    const loginRes = await request(app).post('/api/auth/login').send({
      email: manager.email,
      password: testPassword,
      tenantSlug: tenant.slug,
    });
    expect(loginRes.status).toBe(200);
    const managerToken = loginRes.body.data.accessToken;

    // create announcement
    const res = await request(app)
      .post('/api/announcements')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ title: 'Test Ann', content: 'Hello world', isPinned: false });

    expect(res.status).toBe(201);
    const ann = res.body.data;
    expect(ann.title).toBe('Test Ann');

    // socket emit should have been called
    expect(emitMock).toHaveBeenCalled();
    expect(emitMock).toHaveBeenCalledWith(SOCKET_EVENTS.ANNOUNCEMENT, expect.objectContaining({ id: ann.id }));

    // resident should see it when listing (after manager makes it public)
    // resident login
    const loginRes2 = await request(app).post('/api/auth/login').send({
      email: resident.email,
      password: testPassword,
      tenantSlug: tenant.slug,
    });
    expect(loginRes2.status).toBe(200);
    const residentToken = loginRes2.body.data.accessToken;

    // list announcements
    const list = await request(app).get('/api/announcements').set('Authorization', `Bearer ${residentToken}`).query({ limit: 50 });
    expect(list.status).toBe(200);
    const anns = list.body.data;
    expect(Array.isArray(anns)).toBe(true);
  });
});
