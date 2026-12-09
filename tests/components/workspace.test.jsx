// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../../src/app/App.jsx';
import { WorkspaceProvider } from '../../src/context/Workspace.jsx';
import { emptyWorkspace } from '../../src/domain/workspace.js';
import { storageKey } from '../../src/storage/workspaceStorage.js';

beforeEach(() => {
  localStorage.removeItem(storageKey);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

function mount(path = '/tasks', props = {}) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <WorkspaceProvider seed={emptyWorkspace} {...props}>
        <App />
      </WorkspaceProvider>
    </MemoryRouter>,
  );
  return user;
}

it('validates, creates, edits, cancels deletion and actually deletes a task', async () => {
  const user = mount();
  await screen.findByRole('heading', { name: 'Görevler' });
  const trigger = screen.getAllByRole('button', { name: 'Yeni görev' })[0];
  await user.click(trigger);
  const dialog = screen.getByRole('dialog');
  const input = within(dialog).getByRole('textbox', { name: 'Başlık' });
  expect(input).toHaveFocus();
  await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }));
  expect(input).toHaveAccessibleDescription('Bu alan zorunludur.');
  await user.type(input, 'Örnek kayıt');
  await user.keyboard('{Enter}');
  expect(trigger).toHaveFocus();
  await user.click(screen.getByRole('button', { name: /Örnek kayıt/ }));
  await user.click(screen.getByRole('button', { name: 'Düzenle' }));
  await user.clear(screen.getByRole('textbox', { name: 'Başlık' }));
  await user.type(screen.getByRole('textbox', { name: 'Başlık' }), 'Yeni başlık');
  await user.click(screen.getByRole('button', { name: 'Kaydet' }));
  await user.click(screen.getByRole('button', { name: /Yeni başlık/ }));
  await user.click(screen.getByRole('button', { name: 'Sil' }));
  await user.click(screen.getByRole('button', { name: 'Vazgeç' }));
  expect(screen.getByRole('heading', { name: 'Yeni başlık' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Sil' }));
  await user.click(screen.getByRole('button', { name: 'Sil', exact: true }));
  expect(screen.queryByRole('button', { name: /Yeni başlık/ })).toBeNull();
});

it('persists language and theme and previews empty-workspace replacement before confirmation', async () => {
  const user = mount('/settings');
  await screen.findByRole('heading', { name: 'Ayarlar' });
  await user.click(screen.getByRole('button', { name: 'Koyu' }));
  await user.selectOptions(screen.getByLabelText('Dil'), 'en');
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  expect(document.documentElement).toHaveAttribute('lang', 'en');
  expect(JSON.parse(localStorage.getItem(storageKey)).settings).toEqual({
    language: 'en',
    theme: 'dark',
  });
  await user.click(screen.getByRole('button', { name: 'Create empty workspace' }));
  expect(screen.getByRole('dialog')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('retains form contents when quota blocks persistence and announces the error', async () => {
  const user = mount('/tasks', {
    getStorage: () => ({
      getItem: () => JSON.stringify(emptyWorkspace()),
      setItem: () => {
        throw new DOMException('Full', 'QuotaExceededError');
      },
    }),
  });
  await screen.findByRole('heading', { name: 'Görevler' });
  await user.click(screen.getAllByRole('button', { name: 'Yeni görev' })[0]);
  await user.type(screen.getByRole('textbox', { name: 'Başlık' }), 'Taslak');
  await user.click(screen.getByRole('button', { name: 'Kaydet' }));
  expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
    'depolama alanı dolu',
  );
  expect(screen.getByRole('textbox', { name: 'Başlık' })).toHaveValue('Taslak');
});
