import { test, expect } from '@playwright/test';

// API-level announcement flow: manager creates an announcement and resident can list it.

const API_BASE = process.env.API_BASE || 'http://localhost:5000/api';
const tenantSlug = process.env.TENANT_SLUG || 'green-valley';
const managerEmail = process.env.MANAGER_EMAIL || 'manager@greenvalley.com';
const managerPassword = process.env.MANAGER_PASSWORD || 'Manager@123';
const residentEmail = process.env.RESIDENT_EMAIL || 'resident@greenvalley.com';
const residentPassword = process.env.RESIDENT_PASSWORD || 'Resident@123';

test('manager create announcement visible to residents via API', async ({ request: apiRequest }) => {
  const title = `E2E Ann ${Date.now()}`;

  const managerLogin = await apiRequest.post(`${API_BASE}/auth/login`, {
    data: { email: managerEmail, password: managerPassword, tenantSlug },
  });
  expect(managerLogin.ok()).toBeTruthy();
  const managerLoginBody = await managerLogin.json();
  const managerToken = managerLoginBody.data.accessToken;

  const create = await apiRequest.post(`${API_BASE}/announcements`, {
    headers: { Authorization: `Bearer ${managerToken}` },
    data: { title, content: 'Playwright E2E announcement', isPinned: false },
  });
  expect(create.ok()).toBeTruthy();
  const created = await create.json();
  expect(created.data).toBeDefined();

  const residentLogin = await apiRequest.post(`${API_BASE}/auth/login`, {
    data: { email: residentEmail, password: residentPassword, tenantSlug },
  });
  expect(residentLogin.ok()).toBeTruthy();
  const residentLoginBody = await residentLogin.json();
  const residentToken = residentLoginBody.data.accessToken;

  const list = await apiRequest.get(`${API_BASE}/announcements?limit=20`, {
    headers: { Authorization: `Bearer ${residentToken}` },
  });
  expect(list.ok()).toBeTruthy();
  const listBody = await list.json();
  const anns = listBody.data as Array<{ title: string }>;
  expect(Array.isArray(anns)).toBe(true);
  expect(anns.find((a) => a.title === title)).toBeTruthy();
});
