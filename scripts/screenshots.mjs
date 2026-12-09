import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const url = process.env.TASKFLOW_CAPTURE_URL ?? 'http://127.0.0.1:4173';
const executablePath = process.env.TASKFLOW_CHROMIUM_EXECUTABLE;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const finalDir = 'docs/screenshots';
const qaDir = '.artifacts/visual-qa';
await Promise.all([mkdir(finalDir, { recursive: true }), mkdir(qaDir, { recursive: true })]);
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  colorScheme: 'light',
  timezoneId: 'Europe/Istanbul',
  reducedMotion: 'reduce',
});
const page = await context.newPage();
await page.clock.setFixedTime(new Date('2026-12-09T12:00:00Z'));
const project = '/projects/da7af100-0000-4000-8000-000000000007';
async function go(path) {
  await page.goto(url + path);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => document.fonts.ready);
}
async function capture(directory, name) {
  await page.screenshot({ path: directory + '/' + name + '.png', animations: 'disabled' });
}
try {
  for (const [path, name] of [
    ['/', '01-Overview-Desktop'],
    ['/tasks', '02-Task-Management'],
    ['/board', '03-Kanban-Board'],
    [project, '04-Project-Detail'],
  ]) {
    await go(path);
    await capture(finalDir, name);
  }
  await page.getByRole('button', { name: 'Yeni görev', exact: true }).first().click();
  await page.getByRole('dialog').waitFor();
  await capture(qaDir, 'create');
  await page.getByRole('dialog').getByRole('button', { name: 'Kaydet' }).click();
  await capture(qaDir, 'invalid');
  await go('/tasks');
  await page.locator('.task-title').first().click();
  await page.getByRole('dialog').waitFor();
  await capture(qaDir, 'drawer');
  await go('/team');
  await capture(qaDir, 'team');
  await go('/settings');
  await capture(qaDir, 'settings');
  await page.getByRole('button', { name: 'Koyu', exact: true }).click();
  await go('/');
  await capture(qaDir, 'dark-overview');
  await go('/settings');
  await page.getByRole('button', { name: 'Açık', exact: true }).click();
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 701 ? 844 : 1000 });
    await go(width < 701 ? '/tasks' : '/');
    await capture(qaDir, 'width-' + width);
    if (width === 390) {
      await capture(finalDir, '05-Mobile-Workspace');
      await page.getByRole('button', { name: 'Menüyü aç' }).click();
      await page.getByRole('dialog').waitFor();
      await capture(qaDir, 'mobile-nav');
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await go('/settings');
  await page.getByRole('button', { name: 'Boş alan oluştur' }).click();
  await page.getByRole('button', { name: 'Onayla' }).click();
  await go('/');
  await capture(qaDir, 'empty-overview');
} finally {
  await browser.close();
}
