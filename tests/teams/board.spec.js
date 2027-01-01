import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const field = (p, name) => p.locator('[name="' + name + '"]');
const submit = (p) => p.locator('form .primary').click();
async function keepKey(p) {
  const key = await p.locator('.secret textarea').inputValue();
  await p.locator('dialog .primary').click();
  return key;
}
async function invite(page, role) {
  await page.getByRole('button', { name: /Team \(/ }).click();
  await field(page, 'role').selectOption(role);
  await submit(page);
  return keepKey(page);
}
async function join(p, code, alias) {
  await p.goto('/?lang=en');
  await btn(p, 'Join').first().click();
  await field(p, 'key').fill(code);
  await field(p, 'name').fill(alias);
  await submit(p);
  return keepKey(p);
}
test('separate browsers collaborate, reject stale edits, revoke membership and erase the board', async ({
  browser,
  page,
  browserName,
}) => {
  const guest = await browser.newPage({
    baseURL: 'https://127.0.0.1:8795',
    ignoreHTTPSErrors: true,
  });
  const faults = [];
  await page.addInitScript(() => {
    window.cspViolations = [];
    window.addEventListener('securitypolicyviolation', (event) =>
      window.cspViolations.push(event.effectiveDirective),
    );
  });
  for (const tab of [guest, page]) tab.on('pageerror', (err) => faults.push(err.message));
  await page.goto('/?lang=en');
  await field(page, 'team').fill('Studio');
  await field(page, 'name').fill('Ada');
  await submit(page);
  const privateKey = await keepKey(page);
  await btn(page, 'New task').click();
  await field(page, 'title').fill('Test release');
  await submit(page);
  await expect(page.locator('.board-card')).toHaveCount(1);
  await join(guest, await invite(page, 'editor'), 'Deniz');
  await btn(page, 'Refresh').click();
  await expect(page.getByRole('button', { name: 'Team (2)' })).toBeVisible();
  await guest.locator('.board-task-title').click();
  await field(guest, 'title').fill('Stale draft');
  await page.locator('.board-card select').selectOption('completed');
  await expect(page.locator('[data-status=completed] .board-card')).toHaveCount(1);
  await submit(guest);
  await expect(guest.getByRole('alert')).toContainText('board changed');
  await expect(field(guest, 'title')).toHaveValue('Stale draft');
  await guest.keyboard.press('Escape');
  await expect(guest.locator('[data-status=completed] .board-card')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('[data-status=completed] .board-card')).toHaveCount(1);
  await btn(page, 'Recent activity').click();
  await expect(page.locator('dialog li').filter({ hasText: 'updated' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  await guest.locator('.board-card select').selectOption('in_progress');
  await expect(guest.locator('[data-status=in_progress] .board-card')).toHaveCount(1);
  await btn(page, 'Refresh').click();
  await expect(page.locator('[data-status=in_progress] .board-card')).toHaveCount(1);
  await btn(page, 'Team (2)').click();
  page.once('dialog', (d) => d.accept());
  await btn(page, 'Remove').click();
  await expect(btn(page, 'Team (1)')).toBeVisible();
  await btn(guest, 'Refresh').click();
  await expect(field(guest, 'team')).toBeVisible();
  await btn(page, 'Sign out').click();
  await btn(page, 'Sign in').first().click();
  await field(page, 'key').fill(privateKey);
  await submit(page);
  await expect(page.locator('.board-card')).toHaveCount(1);
  if (browserName === 'chromium') {
    const violations = (
      await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    ).violations;
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  }
  for (const width of [320, 390, 768, 1220]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await btn(page, 'Delete board').click();
  await btn(page, 'Delete permanently').click();
  await expect(field(page, 'team')).toBeVisible();
  await guest.close();
  expect(faults).toEqual([]);
  expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
});
