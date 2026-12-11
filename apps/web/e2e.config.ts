import { defineConfig, devices } from '@playwright/test';

const apiOrigin = process.env.API_ORIGIN || 'http://localhost:5000';
const apiBase = process.env.API_BASE || `${apiOrigin}/api`;
const webBase = process.env.WEB_BASE || process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

process.env.API_ORIGIN = apiOrigin;
process.env.API_BASE = apiBase;
process.env.WEB_BASE = webBase;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: webBase,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
