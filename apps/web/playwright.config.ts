import { defineConfig, devices } from '@playwright/test';

const rootDir = '../..';
const apiPort = process.env.E2E_API_PORT || '5001';
const webPort = process.env.E2E_WEB_PORT || '3001';
const apiOrigin = process.env.API_ORIGIN || `http://localhost:${apiPort}`;
const apiBase = process.env.API_BASE || `${apiOrigin}/api`;
const webBase = process.env.WEB_BASE || `http://localhost:${webPort}`;

process.env.API_ORIGIN = apiOrigin;
process.env.API_BASE = apiBase;
process.env.WEB_BASE = webBase;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: webBase,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'npm run dev --workspace=apps/api',
      cwd: rootDir,
      env: {
        ...process.env,
        PORT: apiPort,
        FRONTEND_URL: webBase,
        DISABLE_RATE_LIMITS: 'true',
      },
      url: process.env.API_HEALTH_URL || `${apiOrigin}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --port ${webPort}`,
      cwd: '.',
      env: {
        ...process.env,
        PORT: webPort,
        NEXT_PUBLIC_API_URL: apiBase,
      },
      url: webBase,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
