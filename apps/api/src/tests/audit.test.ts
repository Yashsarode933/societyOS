import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';
import { sign } from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const genToken = (user: any) => sign(user, JWT_SECRET);

describe('Audit logs API', () => {
  let tenantId: string;
  let managerToken: string;
  let superToken: string;
  let userId: string;

  beforeEach(async () => {
    const tenant = await prisma.tenant.create({ data: { name: 'T1', slug: 't1', status: 'ACTIVE' } });
    tenantId = tenant.id;
    const user = await prisma.user.create({ data: { email: 'm@t.com', firstName: 'M', lastName: 'G', role: 'MANAGER', tenantId } });
    userId = user.id;
    managerToken = genToken({ id: user.id, email: user.email, role: 'MANAGER', tenantId });
    superToken = genToken({ id: 'super', email: 'a@a.com', role: 'SUPER_ADMIN', tenantId: null });

    // create some audit logs
    await prisma.auditLog.createMany({ data: [
      { tenantId, userId: user.id, action: 'CREATE', entity: 'Document', entityId: 'd1' },
      { tenantId, userId: user.id, action: 'UPDATE', entity: 'Document', entityId: 'd1' },
      { tenantId, userId: user.id, action: 'DELETE', entity: 'Announcement', entityId: 'a1' },
    ]});
  });

  it('allows manager to list tenant audit logs', async () => {
    const res = await request(app).get('/api/audit').set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('filters by action and entity', async () => {
    const res = await request(app).get('/api/audit').query({ action: 'CREATE', entity: 'Document' }).set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    const rows = res.body.data;
    expect(rows.every((r: any) => r.action === 'CREATE' && r.entity === 'Document')).toBe(true);
  });

  it('super admin can request platform-wide logs by tenantId', async () => {
    const res = await request(app).get('/api/audit').query({ tenantId }).set('Authorization', `Bearer ${superToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('export CSV returns csv content', async () => {
    const res = await request(app).get('/api/audit/export').set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.text.split('\n').length).toBeGreaterThanOrEqual(2); // header + rows
  });
});
