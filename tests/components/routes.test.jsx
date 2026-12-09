// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../../src/app/App.jsx';
import { WorkspaceProvider } from '../../src/context/Workspace.jsx';
import { demoWorkspace } from '../../src/data/demo.js';
import { emptyWorkspace } from '../../src/domain/workspace.js';
import { exportBackup, storageKey } from '../../src/storage/workspaceStorage.js';

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }) => children,
  PieChart: ({ children }) => children,
  Pie: () => null,
}));

const demo = () => demoWorkspace(undefined, new Date('2026-12-09T12:00:00Z'));

beforeEach(() => {
  localStorage.removeItem(storageKey);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function mount(path, props = {}) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <WorkspaceProvider seed={demo} {...props}>
        <App />
      </WorkspaceProvider>
    </MemoryRouter>,
  );
  return user;
}

const button = (name) => screen.getByRole('button', { name, exact: true });
const mainHeading = (name) => screen.findByRole('heading', { name, level: 1 }, { timeout: 5000 });

it('switches from the overview metric to the canonical filtered task list', async () => {
  const user = mount('/');
  await mainHeading('Genel bakış');
  const completed = screen.getByRole('link', { name: /Tamamlandı\s*11/ });
  await user.click(completed);
  await mainHeading('Görevler');
  expect(screen.getByRole('combobox', { name: 'Durum' })).toHaveValue('completed');
  await user.click(button('Temizle'));
  expect(screen.getByRole('combobox', { name: 'Durum' })).toHaveValue('');
  await user.click(button('Sonraki sayfa'));
  expect(screen.getByText('2 / 3')).toBeVisible();
  await user.click(button('Önceki sayfa'));
  expect(screen.getByText('1 / 3')).toBeVisible();
});

it('opens the project detail and derives its workload from linked tasks', async () => {
  const user = mount('/projects');
  await mainHeading('Projeler');
  await user.click(screen.getByRole('link', { name: 'Web Sitesi Yenileme', exact: true }));
  await mainHeading('Web Sitesi Yenileme');
  expect(screen.getByRole('progressbar', { name: 'Tamamlanma oranı' })).toHaveAttribute(
    'value',
    '25',
  );
  expect(screen.getByText('2 / 8 görev tamamlandı')).toBeVisible();
  await user.click(button('Projeyi düzenle'));
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil', exact: true }),
  );
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil', exact: true }),
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Bu projeye bağlı görevler var.');
});

it('shows real workload and allows a team card to link to an assignee filter', async () => {
  const user = mount('/team');
  await mainHeading('Ekip');
  const card = screen
    .getAllByRole('article')
    .find((element) => element.textContent.includes('Selin Kaya'));
  expect(card).toBeDefined();
  expect(within(card).getByText('selin.kaya@example.com')).toBeVisible();
  await user.click(within(card).getByRole('link', { name: 'Görevleri gör' }));
  await mainHeading('Görevler');
  expect(screen.getByRole('combobox', { name: 'Atanan kişi' })).toHaveDisplayValue('Selin Kaya');
});

it('uses the card status selector to update shared state', async () => {
  const user = mount('/board');
  await mainHeading('Pano');
  const source = screen.getByRole('region', { name: 'Bekliyor' });
  const select = within(source).getByLabelText('TF-008 durumunu değiştir');
  await user.selectOptions(select, 'completed');
  expect(
    within(screen.getByRole('region', { name: 'Tamamlandı' })).getByText(
      'İçerik revizyonunu planla',
    ),
  ).toBeVisible();
  const restored = JSON.parse(localStorage.getItem(storageKey));
  expect(restored.tasks.find(({ number }) => number === 8).completedAt).toBeTruthy();
});

it('rejects an invalid import, previews replacement, and writes only on confirmation', async () => {
  const user = mount('/settings');
  await mainHeading('Ayarlar');
  const input = document.querySelector('input[type="file"]');
  function backup(text) {
    const file = new File([text], 'taskflow.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => text });
    return file;
  }
  await user.upload(input, backup('no JSON'));
  expect(await screen.findByRole('alert')).toHaveTextContent('geçerli JSON değil');
  await user.upload(input, backup(exportBackup(emptyWorkspace())));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveTextContent('0 görev, 0 proje ve 0 ekip üyesi');
  expect(JSON.parse(localStorage.getItem(storageKey)).tasks).toHaveLength(32);
  await user.click(within(dialog).getByRole('button', { name: 'Onayla' }));
  expect(JSON.parse(localStorage.getItem(storageKey)).tasks).toHaveLength(0);
});

it('allows recovery only after an explicit replacement and does not erase damaged raw data first', async () => {
  localStorage.setItem(storageKey, '{invalid');
  const user = mount('/settings');
  await mainHeading('Ayarlar');
  expect(screen.getByRole('alert')).toHaveTextContent('Kayıtlı veriyi korumak');
  expect(button('Yeni görev')).toBeDisabled();
  await user.click(button('Boş alan oluştur'));
  expect(localStorage.getItem(storageKey)).toBe('{invalid');
  await user.click(button('Onayla'));
  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual(emptyWorkspace());
  expect(button('Yeni görev')).toBeEnabled();
});
