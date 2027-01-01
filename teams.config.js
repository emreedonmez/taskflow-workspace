import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/teams',
  workers: 1,
  timeout: 50000,
  reporter: 'list',
  use: {
    baseURL: 'https://127.0.0.1:8795',
    ignoreHTTPSErrors: true,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: ['chromium', 'firefox', 'webkit'].map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
});
