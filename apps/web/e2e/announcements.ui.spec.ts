import { test, expect } from '@playwright/test';

const WEB_BASE = process.env.WEB_BASE || 'http://localhost:3000';
const TENANT_SLUG = process.env.TENANT_SLUG || 'green-valley';
const MANAGER_EMAIL = process.env.MANAGER_EMAIL || 'manager@greenvalley.com';
const MANAGER_PASSWORD = process.env.MANAGER_PASSWORD || 'Manager@123';
const RESIDENT_EMAIL = process.env.RESIDENT_EMAIL || 'resident@greenvalley.com';
const RESIDENT_PASSWORD = process.env.RESIDENT_PASSWORD || 'Resident@123';

test('manager creates announcement via UI and resident sees it in real time', async ({ browser }) => {
  const uniqueTitle = `UI E2E Ann ${Date.now()}`;
  const content = 'This announcement was created by Playwright UI test';

  const residentContext = await browser.newContext();
  const residentPage = await residentContext.newPage();
  await residentPage.goto(`${WEB_BASE}/login`);
  await residentPage.getByPlaceholder('Email').fill(RESIDENT_EMAIL);
  await residentPage.getByPlaceholder('Password').fill(RESIDENT_PASSWORD);
  await residentPage.getByPlaceholder('Society slug (e.g. green-valley)').fill(TENANT_SLUG);
  await residentPage.getByRole('button', { name: 'Login' }).click();
  await expect(residentPage).toHaveURL(/\/dashboard/);
  await residentPage.goto(`${WEB_BASE}/announcements`);
  await expect(residentPage.getByRole('heading', { name: 'Announcements' })).toBeVisible();

  const managerContext = await browser.newContext();
  const managerPage = await managerContext.newPage();
  await managerPage.goto(`${WEB_BASE}/login`);

  await managerPage.getByPlaceholder('Email').fill(MANAGER_EMAIL);
  await managerPage.getByPlaceholder('Password').fill(MANAGER_PASSWORD);
  await managerPage.getByPlaceholder('Society slug (e.g. green-valley)').fill(TENANT_SLUG);
  await managerPage.getByRole('button', { name: 'Login' }).click();
  await expect(managerPage).toHaveURL(/\/manager\/overview/);

  await managerPage.goto(`${WEB_BASE}/manager/announcements`);
  await expect(managerPage.getByRole('heading', { name: 'Manage Announcements' })).toBeVisible();

  await managerPage.getByPlaceholder('Title').fill(uniqueTitle);
  await managerPage.getByPlaceholder('Content').fill(content);
  await managerPage.getByRole('button', { name: 'Create Announcement' }).click();

  await expect(managerPage.locator(`text=${uniqueTitle}`)).toBeVisible();
  await expect(residentPage.locator(`text=${uniqueTitle}`)).toBeVisible({ timeout: 15_000 });

  await managerContext.close();
  await residentContext.close();
});
