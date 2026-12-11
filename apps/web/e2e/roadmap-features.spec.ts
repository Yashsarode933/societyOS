import { test, expect, type APIRequestContext } from '@playwright/test';

const API_ORIGIN = process.env.API_ORIGIN || 'http://localhost:5000';
const API_BASE = process.env.API_BASE || `${API_ORIGIN}/api`;
const TENANT_SLUG = process.env.TENANT_SLUG || 'green-valley';
const MANAGER_EMAIL = process.env.MANAGER_EMAIL || 'manager@greenvalley.com';
const MANAGER_PASSWORD = process.env.MANAGER_PASSWORD || 'Manager@123';
const RESIDENT_EMAIL = process.env.RESIDENT_EMAIL || 'resident@greenvalley.com';
const RESIDENT_PASSWORD = process.env.RESIDENT_PASSWORD || 'Resident@123';
const SUPER_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@societyos.com';
const SUPER_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123';
const SUPER_TENANT_SLUG = process.env.SUPER_ADMIN_TENANT_SLUG || 'platform-admin';

const login = async (
  request: APIRequestContext,
  email: string,
  password: string,
  tenantSlug: string
) => {
  const res = await request.post(`${API_BASE}/auth/login`, {
    data: { email, password, tenantSlug },
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return body.data.accessToken as string | undefined;
};

test.describe('Roadmap API features', () => {
  test('super admin can list and update tenant subscriptions', async ({ request }) => {
    const token = await login(request, SUPER_EMAIL, SUPER_PASSWORD, SUPER_TENANT_SLUG);
    expect(token).toBeTruthy();

    const list = await request.get(`${API_BASE}/billing/subscriptions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(list.ok()).toBeTruthy();
    const tenants = (await list.json()).data as Array<{ id: string; slug: string }>;
    const greenValley = tenants.find((tenant) => tenant.slug === TENANT_SLUG);
    expect(greenValley).toBeTruthy();

    const update = await request.patch(`${API_BASE}/billing/subscriptions/${greenValley!.id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { plan: 'PRO', maxMembers: 500 },
    });
    expect(update.ok()).toBeTruthy();
    expect((await update.json()).data.plan).toBe('PRO');
  });

  test('manager can create, update, and deactivate amenities', async ({ request }) => {
    const token = await login(request, MANAGER_EMAIL, MANAGER_PASSWORD, TENANT_SLUG);
    expect(token).toBeTruthy();

    const name = `E2E Hall ${Date.now()}`;
    const created = await request.post(`${API_BASE}/amenities`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { name, capacity: 40, pricePerHour: 250 },
    });
    expect(created.ok()).toBeTruthy();
    const amenityId = (await created.json()).data.id as string;

    const updated = await request.patch(`${API_BASE}/amenities/${amenityId}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { name: `${name} Updated`, pricePerHour: 300 },
    });
    expect(updated.ok()).toBeTruthy();

    const deactivated = await request.delete(`${API_BASE}/amenities/${amenityId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(deactivated.ok()).toBeTruthy();
    expect((await deactivated.json()).data.isActive).toBe(false);
  });

  test('complaint comments can be listed and added', async ({ request }) => {
    const residentToken = await login(request, RESIDENT_EMAIL, RESIDENT_PASSWORD, TENANT_SLUG);
    const managerToken = await login(request, MANAGER_EMAIL, MANAGER_PASSWORD, TENANT_SLUG);
    expect(residentToken).toBeTruthy();
    expect(managerToken).toBeTruthy();

    const title = `E2E Comment Test ${Date.now()}`;
    const created = await request.post(`${API_BASE}/complaints`, {
      headers: { Authorization: `Bearer ${residentToken}` },
      data: {
        title,
        description: 'Testing complaint comment thread via E2E',
        category: 'Maintenance',
      },
    });
    expect(created.ok()).toBeTruthy();
    const complaintId = (await created.json()).data.id as string;

    await request.patch(`${API_BASE}/complaints/${complaintId}/status`, {
      headers: { Authorization: `Bearer ${managerToken}` },
      data: { status: 'IN_PROGRESS', comment: 'Team assigned' },
    });

    const listed = await request.get(`${API_BASE}/complaints/${complaintId}/comments`, {
      headers: { Authorization: `Bearer ${residentToken}` },
    });
    expect(listed.ok()).toBeTruthy();
    expect((await listed.json()).data.length).toBeGreaterThanOrEqual(1);

    const added = await request.post(`${API_BASE}/complaints/${complaintId}/comments`, {
      headers: { Authorization: `Bearer ${residentToken}` },
      data: { content: 'Following up on this issue' },
    });
    expect(added.ok()).toBeTruthy();
  });

  test('authenticated user can list active sessions', async ({ request }) => {
    const token = await login(request, RESIDENT_EMAIL, RESIDENT_PASSWORD, TENANT_SLUG);
    expect(token).toBeTruthy();

    const sessions = await request.get(`${API_BASE}/auth/sessions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(sessions.ok()).toBeTruthy();
    expect(Array.isArray((await sessions.json()).data)).toBeTruthy();
  });
});
