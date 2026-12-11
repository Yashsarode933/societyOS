import { test, expect } from '@playwright/test';

// NOTE: These tests assume a running dev server and seeded users.
// Manager: manager@greenvalley.com / Manager@123
// Super Admin: admin@societyos.com / SuperAdmin@123

test.describe('Audit export flows', () => {
  test('manager can export tenant audit CSV', async ({ page, request }) => {
    // login via API
    const backend = 'http://localhost:5000';
    const login = await request.post(`${backend}/api/auth/login`, { data: { email: 'manager@greenvalley.com', password: 'Manager@123', tenantSlug: 'green-valley' } });
    expect(login.ok()).toBeTruthy();
    const body = await login.json();
    const token = body.data?.accessToken;
    expect(token).toBeTruthy();

    await page.addInitScript((t) => localStorage.setItem('accessToken', t), token);
    await page.goto('/manager/audit');
    await page.waitForSelector('text=Export CSV');

    // trigger export via API to simplify test
    const exportRes = await request.get(`${backend}/api/audit/export`, { headers: { Authorization: `Bearer ${token}` } });
    expect(exportRes.ok()).toBeTruthy();
    expect(exportRes.headers()['content-type']).toContain('text/csv');
  });

  test('super-admin must provide tenantId to export and export creates audit entry', async ({ request }) => {
    // login as super admin
    const backend = 'http://localhost:5000';
    const login = await request.post(`${backend}/api/auth/login`, { data: { email: 'admin@societyos.com', password: 'SuperAdmin@123', tenantSlug: 'platform-admin' } });
    expect(login.ok()).toBeTruthy();
    const body = await login.json();
    const token = body.data?.accessToken;
    expect(token).toBeTruthy();

    // attempt export without tenantId should return 400
    const resFail = await request.get(`${backend}/api/audit/export`, { headers: { Authorization: `Bearer ${token}` } });
    expect(resFail.status()).toBe(400);

    // perform export with tenantId
    const tenants = await request.get(`${backend}/api/societies`, { headers: { Authorization: `Bearer ${token}` } });
    const tenantsJson = await tenants.json();
    const tenantId = tenantsJson.data?.[0]?.id;
    expect(tenantId).toBeTruthy();

    const res = await request.get(`${backend}/api/audit/export?tenantId=${tenantId}`, { headers: { Authorization: `Bearer ${token}` } });
    expect(res.ok()).toBeTruthy();
    expect(res.headers()['content-type']).toContain('text/csv');

    // check audit entry exists
    const audits = await request.get(`${backend}/api/audit?action=EXPORT&tenantId=${tenantId}`, { headers: { Authorization: `Bearer ${token}` } });
    const auditsJson = await audits.json();
    expect(Array.isArray(auditsJson.data)).toBeTruthy();
    expect(auditsJson.data.length).toBeGreaterThanOrEqual(1);
  });
});
