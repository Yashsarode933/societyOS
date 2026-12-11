import request from 'supertest';
import app from '../app';
import { createTenantWithUsers, testPassword } from './helpers';

describe('Documents API', () => {
  it('manager can create, update, list and delete documents; resident has limited access', async () => {
    const { tenant, resident, manager } = await createTenantWithUsers('docs-api');

    // manager login
    const loginRes = await request(app).post('/api/auth/login').send({
      email: manager.email,
      password: testPassword,
      tenantSlug: tenant.slug,
    });
    expect(loginRes.status).toBe(200);
    const managerToken = loginRes.body.data.accessToken;

    // resident login
    const loginRes2 = await request(app).post('/api/auth/login').send({
      email: resident.email,
      password: testPassword,
      tenantSlug: tenant.slug,
    });
    expect(loginRes2.status).toBe(200);
    const residentToken = loginRes2.body.data.accessToken;

    // Manager creates a private document
    const createRes = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'Manager Doc',
        description: 'Confidential',
        fileUrl: 'https://example.com/doc1.pdf',
        fileType: 'application/pdf',
        fileSize: 12345,
        category: 'policies',
        isPublic: false,
      });
    expect(createRes.status).toBe(201);
    const doc = createRes.body.data;
    expect(doc).toBeDefined();
    expect(doc.name).toBe('Manager Doc');

    // Resident should NOT see the private doc in list
    const resListResident = await request(app)
      .get('/api/documents')
      .set('Authorization', `Bearer ${residentToken}`)
      .query({ limit: 50 });
    expect(resListResident.status).toBe(200);
    const docsResident = resListResident.body.data;
    expect(docsResident.find((d: any) => d.id === doc.id)).toBeUndefined();

    // Manager lists documents and sees it
    const resListManager = await request(app)
      .get('/api/documents')
      .set('Authorization', `Bearer ${managerToken}`)
      .query({ limit: 50 });
    expect(resListManager.status).toBe(200);
    const docsManager = resListManager.body.data;
    expect(docsManager.find((d: any) => d.id === doc.id)).toBeDefined();

    // Resident uploads their own document via direct create (simulate owner)
    const residentCreate = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        name: 'Resident Doc',
        fileUrl: 'https://example.com/res.pdf',
        fileType: 'application/pdf',
        fileSize: 1111,
        isPublic: false,
      });

    // Expect 403 because resident is not allowed to create (route protected)
    expect(residentCreate.status).toBe(403);

    // Manager makes document public
    const updateRes = await request(app)
      .patch(`/api/documents/${doc.id}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ isPublic: true });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.isPublic).toBe(true);

    // Now resident should see the doc in list
    const resListResidentAfter = await request(app)
      .get('/api/documents')
      .set('Authorization', `Bearer ${residentToken}`)
      .query({ limit: 50 });
    expect(resListResidentAfter.status).toBe(200);
    const docsResidentAfter = resListResidentAfter.body.data;
    expect(docsResidentAfter.find((d: any) => d.id === doc.id)).toBeDefined();

    // Get single doc (public) without auth — specify tenant slug so tenant context can be resolved
    const anonGet = await request(app).get(`/api/documents/${doc.id}`).set('x-tenant-slug', tenant.slug);
    expect(anonGet.status).toBe(200);
    expect(anonGet.body.data.id).toBe(doc.id);

    // Manager deletes the doc
    const del = await request(app)
      .delete(`/api/documents/${doc.id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(del.status).toBe(200);

    // Confirm deletion
    const confirm = await request(app)
      .get(`/api/documents/${doc.id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(confirm.status).toBe(404);
  });
});
