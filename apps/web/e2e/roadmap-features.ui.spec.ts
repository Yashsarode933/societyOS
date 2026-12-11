import { test, expect } from '@playwright/test';

const WEB_BASE = process.env.WEB_BASE || 'http://localhost:3000';
const TENANT_SLUG = process.env.TENANT_SLUG || 'green-valley';
const MANAGER_EMAIL = process.env.MANAGER_EMAIL || 'manager@greenvalley.com';
const MANAGER_PASSWORD = process.env.MANAGER_PASSWORD || 'Manager@123';
const RESIDENT_EMAIL = process.env.RESIDENT_EMAIL || 'resident@greenvalley.com';
const RESIDENT_PASSWORD = process.env.RESIDENT_PASSWORD || 'Resident@123';
const SUPER_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@societyos.com';
const SUPER_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123';
const SUPER_TENANT_SLUG = process.env.SUPER_ADMIN_TENANT_SLUG || 'platform-admin';

const loginViaUi = async (
  page: import('@playwright/test').Page,
  email: string,
  password: string,
  tenantSlug: string
) => {
  await page.goto(`${WEB_BASE}/login`);
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByPlaceholder('Society slug (e.g. green-valley)').fill(tenantSlug);
  await page.getByRole('button', { name: 'Login' }).click();
};

test.describe('Roadmap UI features', () => {
  test('manager can manage amenities from the UI', async ({ page }) => {
    const amenityName = `UI Pool ${Date.now()}`;

    await loginViaUi(page, MANAGER_EMAIL, MANAGER_PASSWORD, TENANT_SLUG);
    await expect(page).toHaveURL(/\/manager\/overview/);

    await page.goto(`${WEB_BASE}/manager/amenities`);
    await expect(page.getByRole('heading', { name: 'Amenity Management' })).toBeVisible();

    await page.getByPlaceholder('Name').fill(amenityName);
    await page.getByPlaceholder('Capacity').fill('25');
    await page.getByPlaceholder('Price per hour').fill('150');
    await page.getByRole('button', { name: 'Create Amenity' }).click();

    await expect(page.getByText(amenityName)).toBeVisible();
  });

  test('resident can view security settings and sessions', async ({ page }) => {
    await loginViaUi(page, RESIDENT_EMAIL, RESIDENT_PASSWORD, TENANT_SLUG);
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto(`${WEB_BASE}/settings`);
    await expect(page.getByRole('heading', { name: 'Security Settings' })).toBeVisible();
    await expect(page.getByText('Active Sessions', { exact: true })).toBeVisible();
    await expect(page.getByText('Two-Factor Authentication', { exact: true })).toBeVisible();
  });

  test('resident can expand complaint and see comment thread', async ({ page, request }) => {
    const API_BASE = process.env.API_BASE || 'http://localhost:5000/api';
    const login = await request.post(`${API_BASE}/auth/login`, {
      data: { email: RESIDENT_EMAIL, password: RESIDENT_PASSWORD, tenantSlug: TENANT_SLUG },
    });
    const token = (await login.json()).data.accessToken as string;
    const title = `UI Comment ${Date.now()}`;

    await request.post(`${API_BASE}/complaints`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title,
        description: 'Complaint created for UI comment thread test',
        category: 'Noise',
      },
    });

    await loginViaUi(page, RESIDENT_EMAIL, RESIDENT_PASSWORD, TENANT_SLUG);
    await page.goto(`${WEB_BASE}/complaints`);
    await page.getByText(title).click();
    await expect(page.getByText('Comments')).toBeVisible();
    await page.getByPlaceholder('Add a comment...').fill('UI test comment');
    await page.getByRole('button', { name: 'Post' }).click();
    await expect(page.getByText('UI test comment')).toBeVisible();
  });

  test('super admin can open subscription billing page', async ({ page }) => {
    await loginViaUi(page, SUPER_EMAIL, SUPER_PASSWORD, SUPER_TENANT_SLUG);
    await expect(page).toHaveURL(/\/admin\/analytics/);

    await page.goto(`${WEB_BASE}/admin/subscription`);
    await expect(page.getByRole('heading', { name: 'Subscription Billing' })).toBeVisible();
    await expect(page.getByText('Select tenant plans')).toBeVisible();
  });
});
