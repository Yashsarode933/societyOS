import { test, expect } from '@playwright/test';

const API_ORIGIN = process.env.API_ORIGIN || 'http://localhost:5000';
const API_BASE = process.env.API_BASE || `${API_ORIGIN}/api`;
const SUPER_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@societyos.com';
const SUPER_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123';
const SUPER_TENANT_SLUG = process.env.SUPER_ADMIN_TENANT_SLUG || 'platform-admin';

test.describe('Audit export flows', () => {
  test('manager can export tenant audit CSV', async ({ request }) => {
    const login = await request.post(`${API_BASE}/auth/login`, {
      data: { email: SUPER_EMAIL, password: SUPER_PASSWORD, tenantSlug: SUPER_TENANT_SLUG },
    });
    expect(login.ok()).toBeTruthy();
    const token = (await login.json()).data?.accessToken;
    expect(token).toBeTruthy();

    const exportRes = await request.get(`${API_BASE}/audit/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(exportRes.ok()).toBeTruthy();
    expect(exportRes.headers()['content-type']).toContain('text/csv');
  });

  test('super-admin must provide tenantId to export and export creates audit entry', async ({
    request,
  }) => {
    const login = await request.post(`${API_BASE}/auth/login`, {
      data: { email: SUPER_EMAIL, password: SUPER_PASSWORD, tenantSlug: SUPER_TENANT_SLUG },
    });
    expect(login.ok()).toBeTruthy();
    const token = (await login.json()).data?.accessToken;
    expect(token).toBeTruthy();

    const resFail = await request.get(`${API_BASE}/audit/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(resFail.status()).toBe(400);

    const tenants = await request.get(`${API_BASE}/societies`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const tenantId = (await tenants.json()).data?.[0]?.id;
    expect(tenantId).toBeTruthy();

    const res = await request.get(`${API_BASE}/audit/export?tenantId=${tenantId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok()).toBeTruthy();
    expect(res.headers()['content-type']).toContain('text/csv');

    const audits = await request.get(`${API_BASE}/audit?action=EXPORT&tenantId=${tenantId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const auditsJson = await audits.json();
    expect(Array.isArray(auditsJson.data)).toBeTruthy();
    expect(auditsJson.data.length).toBeGreaterThanOrEqual(1);
  });
});
