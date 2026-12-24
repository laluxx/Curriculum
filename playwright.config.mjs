import { defineConfig, devices } from '@playwright/test';

const chromium = {
  launchOptions: {
    ...(process.env.CHROMIUM && { executablePath: process.env.CHROMIUM }),
    args: ['--enable-unsafe-swiftshader'],
  },
};

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4399/Curriculum/', trace: 'retain-on-failure' },
  webServer: { command: 'node scripts/serve.mjs 4399', url: 'http://localhost:4399/Curriculum/', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, ...chromium } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...chromium } },
  ],
});
