import { defineConfig, devices } from '@playwright/test';

// All URLs and credentials come from the environment — nothing is hard-coded.
export const env = {
  publicUrl: process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000',
  adminUrl: process.env.E2E_ADMIN_URL ?? 'http://localhost:3001',
  apiUrl: process.env.E2E_API_URL ?? 'http://localhost:5080',
  adminEmail: process.env.E2E_ADMIN_EMAIL ?? '',
  adminPassword: process.env.E2E_ADMIN_PASSWORD ?? '',
};

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'off', ignoreHTTPSErrors: false },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', testMatch: /public-site\.spec\.ts/, use: { ...devices['Pixel 7'] } },
  ],
});
