import { defineConfig, devices } from '@playwright/test';

const executablePath = process.env.TASKFLOW_CHROMIUM_EXECUTABLE;
const webkitPath = process.env.TASKFLOW_WEBKIT_EXECUTABLE;
const project = (name, device, path) => ({
  name,
  use: { ...devices[device], launchOptions: path ? { executablePath: path } : {} },
});
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 25000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : 3,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    project('chromium', 'Desktop Chrome', executablePath),
    project('firefox', 'Desktop Firefox'),
    project('webkit', 'Desktop Safari', webkitPath),
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
