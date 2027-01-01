import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
  const messages = [];
  errors.set(page, messages);
  page.on('pageerror', (error) => messages.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') messages.push(message.text());
  });
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00Z'));
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

const heading = (page, name) => page.getByRole('heading', { level: 1, name });
const dialog = (page) => page.getByRole('dialog');
const button = (page, text) => page.getByRole('button', { name: text, exact: true });
const newTask = (page) => page.locator('header.topbar').getByRole('button', { name: 'Yeni görev' });
const save = (page) => button(dialog(page), 'Kaydet').click();
const search = (page) => page.getByRole('searchbox', { name: 'Görev ara' });
const row = (page, title) => page.getByRole('row').filter({ hasText: title });
const titleInput = (page) => dialog(page).getByRole('textbox', { name: 'Başlık' });
const key = 'taskflow-workspace:v1';
async function createTask(page, title) {
  await newTask(page).click();
  await titleInput(page).fill(title);
  await save(page);
}
async function openTask(page, title) {
  await row(page, title)
    .getByRole('button', { name: new RegExp(title) })
    .click();
}

test('first run, task CRUD, validation, focus, reload and canceled deletion', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page, 'Genel bakış')).toBeVisible();
  await expect(page.locator('.metric-total')).toContainText('32');
  await page.getByRole('link', { name: 'Görevler', exact: true }).click();
  await expect(heading(page, 'Görevler')).toBeVisible();
  await newTask(page).focus();
  await page.keyboard.press('Enter');
  await expect(titleInput(page)).toBeFocused();
  await save(page);
  await expect(titleInput(page)).toHaveAccessibleDescription('Bu alan zorunludur.');
  await page.keyboard.press('Escape');
  await expect(newTask(page)).toBeFocused();
  await createTask(page, 'Tarayıcı doğrulaması');
  await search(page).fill('Tarayıcı doğrulaması');
  await openTask(page, 'Tarayıcı doğrulaması');
  await expect(dialog(page).getByRole('heading', { name: 'Tarayıcı doğrulaması' })).toBeVisible();
  await button(dialog(page), 'Düzenle').click();
  await titleInput(page).fill('Tarayıcı doğrulaması II');
  await dialog(page).getByLabel('Öncelik', { exact: true }).selectOption('urgent');
  await save(page);
  await page.reload();
  await expect(search(page)).toHaveValue('Tarayıcı doğrulaması');
  await expect(row(page, 'Tarayıcı doğrulaması II')).toContainText('Acil');
  await openTask(page, 'Tarayıcı doğrulaması II');
  await button(dialog(page), 'Sil').click();
  await expect(button(dialog(page), 'Vazgeç')).toBeFocused();
  await button(dialog(page), 'Vazgeç').click();
  await expect(
    dialog(page).getByRole('heading', { name: 'Tarayıcı doğrulaması II' }),
  ).toBeVisible();
  await button(dialog(page), 'Sil').click();
  await button(dialog(page), 'Sil').click();
  await page.reload();
  await expect(page.getByText('Eşleşen görev bulunamadı.')).toBeVisible();
});

test('Escape cancels a keyboard move without writing a task or activity change', async ({
  page,
}) => {
  await page.goto('/board');
  await createTask(page, 'Sütun denemesi');
  await search(page).fill('Sütun denemesi');
  const pending = page.getByRole('region', { name: 'Bekliyor', exact: true });
  const handle = pending.getByRole('button', { name: 'TF-033 görevini sürükle' });
  const snapshot = () => page.evaluate((k) => localStorage.getItem(k), key);
  await handle.focus();
  const before = await snapshot();
  expect(before).toContain('Sütun denemesi');
  await page.keyboard.press('Space');
  await expect(handle).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('region', { name: 'Devam ediyor', exact: true })).toHaveClass(
    /is-over/,
  );
  await page.keyboard.press('Escape');
  await expect(handle).not.toHaveAttribute('aria-pressed', 'true');
  await expect(handle).toBeFocused();
  expect(await snapshot()).toEqual(before);
  await page.reload();
  await expect(pending.getByRole('button', { name: 'Sütun denemesi' })).toBeVisible();
});

test('pointer and keyboard Kanban changes update completion, history, list and overview', async ({
  page,
}) => {
  await page.goto('/board');
  await expect(heading(page, 'Pano')).toBeVisible();
  await createTask(page, 'Pano hareketi');
  await search(page).fill('Pano hareketi');
  const target = page.getByRole('region', { name: 'Devam ediyor', exact: true });
  await expect(target).toBeVisible();
  const handle = page.getByRole('button', { name: 'TF-033 görevini sürükle' });
  const start = await handle.boundingBox();
  const end = await target.boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + 90, { steps: 12 });
  await page.mouse.up();
  await expect(target.getByRole('button', { name: 'Pano hareketi' })).toBeVisible();
  await handle.focus();
  await page.keyboard.press('Space');
  await expect(handle).toHaveAttribute('aria-pressed', 'true');
  await expect(target).toHaveClass(/is-over/);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('region', { name: 'Tamamlandı', exact: true })).toHaveClass(
    /is-over/,
  );
  await page.keyboard.press('Space');
  await expect(
    page
      .getByRole('region', { name: 'Tamamlandı', exact: true })
      .getByRole('button', { name: 'Pano hareketi' }),
  ).toBeVisible();
  await expect(handle).toBeFocused();
  const moved = await page.evaluate(
    (storageKey) => JSON.parse(localStorage.getItem(storageKey)),
    key,
  );
  expect(moved.tasks.find(({ title }) => title === 'Pano hareketi').completedAt).toBeTruthy();
  expect(
    moved.activities.filter(({ title, kind }) => title === 'Pano hareketi' && kind === 'status'),
  ).toHaveLength(2);
  await page.getByRole('link', { name: 'Liste', exact: true }).click();
  await expect(row(page, 'Pano hareketi')).toContainText('Tamamlandı');
  await page.getByRole('link', { name: 'Genel bakış', exact: true }).click();
  await expect(page.locator('.metric-completed .metric-number')).toHaveText(
    String(moved.tasks.filter(({ status }) => status === 'completed').length),
  );
});

test('project and employee CRUD, workload and referential conflicts', async ({ page }) => {
  await page.goto('/projects');
  await button(page, 'Yeni proje').click();
  await dialog(page).getByRole('textbox', { name: 'Proje adı' }).fill('İzleme Projesi');
  await dialog(page).getByLabel('Durum', { exact: true }).selectOption('active');
  await save(page);
  const project = page.getByRole('link', { name: 'İzleme Projesi', exact: true });
  const href = await project.getAttribute('href');
  await project.click();
  await expect(heading(page, 'İzleme Projesi')).toBeVisible();
  await page.reload();
  await expect(heading(page, 'İzleme Projesi')).toBeVisible();
  const url = new URL(href, page.url());
  const id = url.searchParams.get('project') ?? url.pathname.split('/').pop();
  await page.goto('/projects/?project=' + id);
  await expect(heading(page, 'İzleme Projesi')).toBeVisible();
  await expect(page).toHaveTitle('İzleme Projesi | TaskFlow Workspace');
  await page.getByRole('main').getByRole('link', { name: 'Projeler', exact: true }).click();
  await expect(heading(page, 'Projeler')).toBeVisible();
  await page.goBack();
  await expect(heading(page, 'İzleme Projesi')).toBeVisible();
  await page.getByRole('link', { name: 'Ekip', exact: true }).click();
  await button(page, 'Ekip üyesi ekle').click();
  await dialog(page).getByRole('textbox', { name: 'Ad', exact: true }).fill('Ada');
  await dialog(page).getByRole('textbox', { name: 'Soyad', exact: true }).fill('Doğan');
  await dialog(page).getByRole('textbox', { name: 'E-posta' }).fill('ADA@EXAMPLE.COM');
  await save(page);
  await newTask(page).click();
  await titleInput(page).fill('İzlemeyi doğrula');
  await dialog(page).getByLabel('Durum', { exact: true }).selectOption('completed');
  await dialog(page).getByLabel('Proje', { exact: true }).selectOption({ label: 'İzleme Projesi' });
  await dialog(page)
    .getByLabel('Atanan kişi', { exact: true })
    .selectOption({ label: 'Ada Doğan' });
  await save(page);
  const person = page.getByRole('article').filter({ hasText: 'Ada Doğan' });
  await expect(person.getByText('ada@example.com')).toBeVisible();
  await expect(person.locator('dd').first()).toHaveText('1');
  await person.getByRole('link', { name: 'Görevleri gör' }).click();
  await expect(row(page, 'İzlemeyi doğrula')).toBeVisible();
  await page.goBack();
  await button(page, 'Düzenle Ada Doğan').click();
  await button(dialog(page), 'Sil').click();
  await button(dialog(page), 'Sil').click();
  await expect(dialog(page).getByRole('alert')).toContainText('atanmış görevler var');
  await page.goto(href);
  await expect(page.getByRole('progressbar', { name: 'Tamamlanma oranı' })).toHaveAttribute(
    'value',
    '100',
  );
  await expect(page.getByText('Ada Doğan', { exact: true }).first()).toBeVisible();
  await button(page, 'Projeyi düzenle').click();
  await button(dialog(page), 'Sil').click();
  await button(dialog(page), 'Sil').click();
  await expect(dialog(page).getByRole('alert')).toContainText('bağlı görevler var');

  await page.goto('/tasks');
  await search(page).fill('İzlemeyi doğrula');
  await openTask(page, 'İzlemeyi doğrula');
  await button(dialog(page), 'Düzenle').click();
  await dialog(page).getByLabel('Proje', { exact: true }).selectOption('');
  await dialog(page).getByLabel('Atanan kişi', { exact: true }).selectOption('');
  await save(page);
  await page.goto(href);
  await button(page, 'Projeyi düzenle').click();
  await dialog(page).getByRole('textbox', { name: 'Proje adı' }).fill('İzleme Projesi II');
  await save(page);
  await expect(heading(page, 'İzleme Projesi II')).toBeVisible();
  await button(page, 'Projeyi düzenle').click();
  await button(dialog(page), 'Sil').click();
  await button(dialog(page), 'Sil').click();
  await expect(heading(page, 'Proje bulunamadı')).toBeVisible();
  await page.goto('/team');
  await button(page, 'Düzenle Ada Doğan').click();
  await dialog(page).getByRole('textbox', { name: 'Unvan' }).fill('QA');
  await save(page);
  await expect(person.getByText('QA', { exact: true })).toBeVisible();
  await button(page, 'Düzenle Ada Doğan').click();
  await button(dialog(page), 'Sil').click();
  await button(dialog(page), 'Sil').click();
  await expect(person).toHaveCount(0);
});

test('URL filters compose, retain Turkish search and support history navigation', async ({
  page,
}) => {
  await page.goto('/tasks');
  await search(page).fill('kalite');
  await page.getByLabel('Durum', { exact: true }).selectOption('pending');
  await expect(page).toHaveURL(/status=pending/);
  await expect(page.locator('.table-toolbar')).toContainText('0 görev');
  await search(page).fill('çevrimdışı');
  await expect(row(page, 'Çevrimdışı açılışı incele')).toBeVisible();
  await page.getByLabel('Öncelik', { exact: true }).selectOption('urgent');
  await expect(page.getByText('Eşleşen görev bulunamadı.')).toBeVisible();
  await page.goBack();
  await expect(row(page, 'Çevrimdışı açılışı incele')).toBeVisible();
  await button(page, 'Temizle').click();
  await expect(page).toHaveURL(/\/tasks$/);
});

test('language, theme, valid JSON restore, CSV content, and invalid import safety', async ({
  page,
}) => {
  await page.goto('/settings');
  await button(page, 'Koyu').click();
  await page.getByLabel('Dil', { exact: true }).selectOption('en');
  await expect(heading(page, 'Settings')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(heading(page, 'Settings')).toBeVisible();
  const backupPromise = page.waitForEvent('download');
  await button(page, 'Download JSON backup').click();
  const backup = await backupPromise;
  const valid = JSON.parse(await readFile(await backup.path(), 'utf8'));
  expect(valid.schemaVersion).toBe(1);
  expect(valid.tasks).toHaveLength(32);
  const csvPromise = page.waitForEvent('download');
  await button(page, 'Download task CSV').click();
  const csv = await csvPromise;
  expect(await readFile(await csv.path(), 'utf8')).toContain('"TF-001"');

  const input = page.locator('input[type=file]');
  const selectFile = (contents) =>
    input.setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(contents),
    });
  await selectFile('{"schemaVersion":999}');
  await expect(page.getByRole('alert')).toContainText('unsupported');
  expect(
    await page.evaluate(
      (storageKey) => JSON.parse(localStorage.getItem(storageKey)).tasks.length,
      key,
    ),
  ).toBe(32);
  await selectFile(JSON.stringify({ ...valid, tasks: [], activities: [] }));
  await expect(dialog(page)).toContainText('0 tasks, 4 projects and 6 team members');
  await button(dialog(page), 'Cancel').click();
  expect(
    await page.evaluate(
      (storageKey) => JSON.parse(localStorage.getItem(storageKey)).tasks.length,
      key,
    ),
  ).toBe(32);
  await selectFile(JSON.stringify({ ...valid, tasks: [], activities: [] }));
  await button(dialog(page), 'Confirm').click();
  await page.goto('/tasks');
  await expect(page.getByText('No tasks yet.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('No tasks yet.')).toBeVisible();
  await page.goto('/undefined-route');
  await expect(heading(page, 'Page not found')).toBeVisible();
});

test('mobile navigation, task editing and status selection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await button(page, 'Menüyü aç').click();
  await dialog(page).getByRole('link', { name: 'Görevler' }).click();
  await expect(heading(page, 'Görevler')).toBeVisible();
  await createTask(page, 'Mobil kayıt');
  await search(page).fill('Mobil kayıt');
  await openTask(page, 'Mobil kayıt');
  await button(dialog(page), 'Düzenle').click();
  await titleInput(page).fill('Mobil kayıt güncel');
  await save(page);
  await button(page, 'Filtrele').click();
  await page.getByLabel('Öncelik', { exact: true }).selectOption('medium');
  await expect(row(page, 'Mobil kayıt güncel')).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Görev görünümü' })
    .getByRole('link', { name: 'Pano' })
    .click();
  await page.getByLabel('TF-033 durumunu değiştir').selectOption('in_progress');
  await page.getByLabel('Gösterilen sütun').selectOption('in_progress');
  await expect(page.getByRole('button', { name: 'Mobil kayıt güncel' })).toBeVisible();
});

test('routes remain within viewport at required widths and the project detail handles unknown IDs', async ({
  page,
}) => {
  test.setTimeout(100000);
  const paths = [
    '/',
    '/tasks',
    '/board',
    '/projects',
    '/projects/da7af100-0000-4000-8000-000000000007',
    '/team',
    '/settings',
  ];
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of paths) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, width + 'px ' + path).toBeLessThanOrEqual(1);
    }
  }
  await page.goto('/projects/no-such-project');
  await expect(heading(page, 'Proje bulunamadı')).toBeVisible();
});

test('axe scans core pages, task modal and drawer, in light and dark', async ({ page }) => {
  test.setTimeout(85000);
  const audit = async (label) => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]),
      label,
    ).toEqual([]);
  };
  for (const theme of ['Açık', 'Koyu']) {
    await page.goto('/settings');
    await button(page, theme).click();
    for (const path of ['/', '/tasks', '/board', '/projects', '/team', '/settings']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await audit(theme + ' ' + path);
    }
    await page.goto('/tasks');
    await newTask(page).click();
    await audit(theme + ' create');
    await page.keyboard.press('Escape');
    await page.locator('.task-title').first().click();
    await audit(theme + ' detail');
  }
});
