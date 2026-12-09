import { useRef, useState } from 'react';
import { Database, Download, HardDrive, Monitor, Moon, Sun, Upload } from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { demoWorkspace } from '../data/demo.js';
import { languages, themes } from '../domain/schema.js';
import { emptyWorkspace } from '../domain/workspace.js';
import { ConfirmBody, ErrorMessage, Modal, PageHeading, Select } from '../components/ui.jsx';
import {
  downloadFile,
  exportBackup,
  maxBackupBytes,
  parseBackup,
  taskCsv,
} from '../storage/workspaceStorage.js';

const themeIcons = { system: Monitor, light: Sun, dark: Moon };

export default function Settings() {
  const { data, today, t, command, replace, locked } = useWorkspace();
  const [staged, setStaged] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [confirmError, setConfirmError] = useState(null);
  const file = useRef(null);
  const invoker = useRef(null);

  function changeSetting(name, value) {
    try {
      command('settings.save', { [name]: value });
      setError(null);
    } catch (problem) {
      setError(problem.code);
    }
  }
  async function readBackup(event) {
    const chosen = event.currentTarget.files[0];
    event.currentTarget.value = '';
    if (!chosen) return;
    setError(null);
    setProcessing(true);
    try {
      if (chosen.size > maxBackupBytes) {
        setError('tooLarge');
        return;
      }
      setStaged({ kind: 'import', data: parseBackup(await chosen.text()) });
    } catch (problem) {
      setError(problem.code ?? 'fileError');
    } finally {
      setProcessing(false);
    }
  }
  function confirm() {
    try {
      const next =
        staged.kind === 'import'
          ? staged.data
          : staged.kind === 'demo'
            ? demoWorkspace(data.settings)
            : emptyWorkspace(data.settings);
      replace(next, staged.kind === 'import' ? 'importSuccess' : 'resetSuccess');
      setStaged(null);
      setError(null);
    } catch (problem) {
      setConfirmError(problem.code);
    }
  }
  function stage(kind, event) {
    invoker.current = event.currentTarget;
    setConfirmError(null);
    setStaged({ kind });
  }
  const name = (extension) => 'taskflow-workspace-' + today + '.' + extension;

  return (
    <>
      <PageHeading title={t('settings')} description={t('settingsIntro')} />
      <div className="settings-stack">
        <section className="panel settings-card">
          <div className="section-icon">
            <Monitor size={21} aria-hidden="true" />
          </div>
          <div>
            <h2>{t('appearance')}</h2>
            <p className="muted">{t('appearanceHelp')}</p>
            <div className="settings-control">
              <span id="theme-label">{t('theme')}</span>
              <div className="theme-picker" role="group" aria-labelledby="theme-label">
                {themes.map((theme) => {
                  const Icon = themeIcons[theme];
                  return (
                    <button
                      type="button"
                      key={theme}
                      aria-pressed={data.settings.theme === theme}
                      disabled={locked}
                      onClick={() => changeSetting('theme', theme)}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {t(theme)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="settings-control">
              <label htmlFor="workspace-language">{t('language')}</label>
              <Select
                id="workspace-language"
                value={data.settings.language}
                disabled={locked}
                onChange={(event) => changeSetting('language', event.target.value)}
              >
                {languages.map((language) => (
                  <option key={language} value={language}>
                    {t(language)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </section>
        <section className="panel settings-card">
          <div className="section-icon">
            <Database size={21} aria-hidden="true" />
          </div>
          <div>
            <h2>{t('backup')}</h2>
            <p className="muted">{t('backupHelp')}</p>
            <div className="settings-actions">
              <button
                className="button"
                type="button"
                disabled={locked}
                onClick={() => downloadFile(exportBackup(data), name('json'), 'application/json')}
              >
                <Download size={16} aria-hidden="true" />
                {t('exportBackup')}
              </button>
              <button
                className="button"
                type="button"
                disabled={locked}
                onClick={() =>
                  downloadFile(taskCsv(data.tasks), name('csv'), 'text/csv;charset=utf-8')
                }
              >
                <Download size={16} aria-hidden="true" />
                {t('exportCsv')}
              </button>
              <button
                className="button"
                type="button"
                disabled={processing}
                onClick={(event) => {
                  invoker.current = event.currentTarget;
                  setConfirmError(null);
                  file.current.click();
                }}
              >
                <Upload size={16} aria-hidden="true" />
                {t(processing ? 'processing' : 'importBackup')}
              </button>
              <input
                ref={file}
                type="file"
                aria-label={t('importBackup')}
                accept=".json,application/json"
                hidden
                onChange={readBackup}
              />
            </div>
            <ErrorMessage>{error && t(error)}</ErrorMessage>
          </div>
        </section>
        <section className="panel settings-card">
          <div className="section-icon destructive-icon">
            <HardDrive size={21} aria-hidden="true" />
          </div>
          <div>
            <h2>{t('resetHeading')}</h2>
            <p className="muted">{t('resetHelp')}</p>
            <div className="settings-actions">
              <button type="button" className="button" onClick={(event) => stage('demo', event)}>
                {t('loadDemo')}
              </button>
              <button
                type="button"
                className="button danger-line"
                onClick={(event) => stage('reset', event)}
              >
                {t('reset')}
              </button>
            </div>
          </div>
        </section>
      </div>
      {staged && (
        <Modal
          title={t({ import: 'importTitle', demo: 'loadDemo', reset: 'reset' }[staged.kind])}
          onClose={() => setStaged(null)}
          returnFocus={invoker}
        >
          <ConfirmBody
            onCancel={() => setStaged(null)}
            onConfirm={confirm}
            error={confirmError}
            text={
              staged.kind === 'import'
                ? t('importPreview', {
                    tasks: staged.data.tasks.length,
                    projects: staged.data.projects.length,
                    employees: staged.data.employees.length,
                  })
                : t(staged.kind === 'demo' ? 'demoConfirm' : 'resetConfirm')
            }
          />
        </Modal>
      )}
    </>
  );
}
