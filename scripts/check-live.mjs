import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const url = process.env.TASKFLOW_LIVE_URL;
if (!url || new URL(url).protocol !== 'https:')
  throw new Error('Set TASKFLOW_LIVE_URL to the HTTPS deployment.');
const base = new URL(url.endsWith('/') ? url : url + '/');
const executablePath = process.env.TASKFLOW_CHROMIUM_EXECUTABLE;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const heading = (page, name) => page.getByRole('heading', { level: 1, name });
const scoped = (target, name) => target.getByRole('button', { name, exact: true });
const dialog = (page) => page.getByRole('dialog');

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400 && response.request().resourceType() !== 'document') {
      errors.push(response.status() + ' ' + response.url());
    }
  });
  const ready = async (route, name) => {
    const response = await page.goto(new URL(route, base).href, {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    });
    assert.equal(response.status(), 200);
    await expect(heading(page, name)).toBeVisible({ timeout: 60000 });
    console.log(response.status(), name, page.url());
  };
  await ready('', 'Genel bakış');
  await ready('tasks/', 'Görevler');
  await ready('projects/da7af100-0000-4000-8000-000000000007/', 'Web Sitesi Yenileme');
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [
      document.fonts.check('14px "Manrope Variable"', 'İıŞş'),
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
    ];
  });
  assert.deepEqual(loaded, [true, true]);

  await scoped(page.locator('header.topbar'), 'Yeni görev').click();
  await dialog(page).getByRole('textbox', { name: 'Başlık' }).fill('Canlı görev kontrolü');
  await scoped(dialog(page), 'Kaydet').click();
  await ready('tasks/', 'Görevler');
  await page.getByRole('searchbox').fill('Canlı görev kontrolü');
  await page.reload({ waitUntil: 'domcontentloaded' });
  const task = page.getByRole('button', { name: /Canlı görev kontrolü/ });
  await task.click();
  await scoped(dialog(page), 'Düzenle').click();
  await dialog(page).getByLabel('Öncelik', { exact: true }).selectOption('urgent');
  await scoped(dialog(page), 'Kaydet').click();
  await expect(page.getByRole('row').filter({ hasText: 'Canlı görev kontrolü' })).toContainText(
    'Acil',
  );
  await task.click();
  await scoped(dialog(page), 'Sil').click();
  await scoped(dialog(page), 'Sil').click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Eşleşen görev bulunamadı.')).toBeVisible({ timeout: 60000 });
  console.log('Task CRUD and refresh passed.');

  await ready('projects/', 'Projeler');
  await scoped(page, 'Yeni proje').click();
  await dialog(page).getByRole('textbox', { name: 'Proje adı' }).fill('Canlı yeni proje');
  await scoped(dialog(page), 'Kaydet').click();
  await page.getByRole('link', { name: 'Canlı yeni proje', exact: true }).click();
  await expect(heading(page, 'Canlı yeni proje')).toBeVisible();
  const projectResponse = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(projectResponse.status(), 200, 'Project refresh must use a published page');
  await expect(heading(page, 'Canlı yeni proje')).toBeVisible({ timeout: 60000 });
  await expect(page).toHaveTitle('Canlı yeni proje | TaskFlow Workspace');
  console.log('Locally created project renders after refresh. HTTP', projectResponse.status());

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  mobile.setDefaultTimeout(60000);
  await mobile.goto(base.href, { waitUntil: 'domcontentloaded' });
  await scoped(mobile, 'Menüyü aç').click();
  await dialog(mobile).getByRole('link', { name: 'Görevler' }).click();
  await scoped(mobile.locator('header.topbar'), 'Yeni görev').click();
  await dialog(mobile).getByRole('textbox', { name: 'Başlık' }).fill('Canlı mobil kontrol');
  await scoped(dialog(mobile), 'Kaydet').click();
  await mobile.getByRole('button', { name: /Canlı mobil kontrol/ }).waitFor();
  assert.equal(
    await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    0,
  );
  assert.deepEqual(errors, []);
  console.log('Mobile create, files, and no unexpected browser errors passed.');
} finally {
  await browser.close();
}
