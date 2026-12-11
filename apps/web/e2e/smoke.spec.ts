import { test, expect } from '@playwright/test';

const API_ORIGIN = process.env.API_ORIGIN || 'http://localhost:5000';
const API_BASE = process.env.API_BASE || `${API_ORIGIN}/api`;
const TENANT_SLUG = process.env.TENANT_SLUG || 'green-valley';
const RESIDENT_EMAIL = process.env.RESIDENT_EMAIL || 'resident@greenvalley.com';
const RESIDENT_PASSWORD = process.env.RESIDENT_PASSWORD || 'Resident@123';
const MANAGER_EMAIL = process.env.MANAGER_EMAIL || 'manager@greenvalley.com';
const MANAGER_PASSWORD = process.env.MANAGER_PASSWORD || 'Manager@123';

type LoginResponse = {
  data: {
    accessToken: string;
  };
};

type ComplaintResponse = {
  data: {
    id: string;
    title: string;
    status: string;
  };
};

type NotificationResponse = {
  data: Array<{ type: string; title: string }>;
};

test('README smoke flow: login, complaint action, notifications, analytics, health', async ({ request }) => {
  const residentLogin = await request.post(`${API_BASE}/auth/login`, {
    data: {
      email: RESIDENT_EMAIL,
      password: RESIDENT_PASSWORD,
      tenantSlug: TENANT_SLUG,
    },
  });
  expect(residentLogin.ok()).toBeTruthy();
  const residentBody = (await residentLogin.json()) as LoginResponse;
  const residentToken = residentBody.data.accessToken;

  const title = `Smoke Water Leak ${Date.now()}`;
  const createComplaint = await request.post(`${API_BASE}/complaints`, {
    headers: { Authorization: `Bearer ${residentToken}` },
    data: {
      title,
      description: 'Corridor pipe leaking near the lift lobby',
      category: 'Plumbing',
      priority: 'HIGH',
    },
  });
  expect(createComplaint.ok()).toBeTruthy();
  const complaint = (await createComplaint.json()) as ComplaintResponse;

  const managerLogin = await request.post(`${API_BASE}/auth/login`, {
    data: {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
      tenantSlug: TENANT_SLUG,
    },
  });
  expect(managerLogin.ok()).toBeTruthy();
  const managerBody = (await managerLogin.json()) as LoginResponse;
  const managerToken = managerBody.data.accessToken;

  const complaints = await request.get(`${API_BASE}/complaints?limit=20`, {
    headers: { Authorization: `Bearer ${managerToken}` },
  });
  expect(complaints.ok()).toBeTruthy();
  await expect.poll(async () => (await complaints.json()).data.some((item: { id: string }) => item.id === complaint.data.id)).toBeTruthy();

  const statusUpdate = await request.patch(`${API_BASE}/complaints/${complaint.data.id}/status`, {
    headers: { Authorization: `Bearer ${managerToken}` },
    data: { status: 'IN_PROGRESS', comment: 'Plumber assigned' },
  });
  expect(statusUpdate.ok()).toBeTruthy();

  const notifications = await request.get(`${API_BASE}/notifications`, {
    headers: { Authorization: `Bearer ${residentToken}` },
  });
  expect(notifications.ok()).toBeTruthy();
  const notificationBody = (await notifications.json()) as NotificationResponse;
  expect(notificationBody.data.some((notification) => notification.type === 'COMPLAINT_UPDATE')).toBeTruthy();

  const analytics = await request.get(`${API_BASE}/analytics`, {
    headers: { Authorization: `Bearer ${managerToken}` },
  });
  expect(analytics.ok()).toBeTruthy();

  const health = await request.get(`${API_ORIGIN}/health`);
  expect(health.ok()).toBeTruthy();
  await expect.poll(async () => (await health.json()).status).toBe('ok');
});
