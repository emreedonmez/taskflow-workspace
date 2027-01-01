import './policy.js';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Layers,
  Plus,
  RefreshCw,
  Users,
  Activity,
  LogOut,
  ArrowRight,
  Languages,
  X,
  Copy,
  Check,
} from 'lucide-react';
import Board from '../pages/Board.jsx';
import { WorkspaceContext } from '../context/Workspace.jsx';
import { OverlayContext } from '../context/Overlay.jsx';
import { translate } from '../i18n/messages.js';
import { localDate } from '../domain/selectors.js';
import { priorities, statuses } from '../domain/schema.js';
import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-ext-400.css';
import '../styles/workspace.css';
import '../styles/responsive.css';
import './teams.css';

function Dialog({ title, children, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="team-dialog"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="team-row">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label={document.documentElement.lang === 'tr' ? 'Kapat' : 'Close'}
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Secret({ value, tr }) {
  const [copied, set] = useState(false);
  const ref = useRef(null);
  return (
    <div className="secret">
      <textarea
        aria-label={tr('Anahtar', 'Key')}
        readOnly
        rows="4"
        ref={ref}
        value={value}
        onFocus={(e) => e.target.select()}
      />
      <button
        className="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set(true);
          } catch {
            ref.current.focus();
            ref.current.select();
          }
        }}
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? tr('Kopyalandı', 'Copied') : tr('Kopyala', 'Copy')}
      </button>
    </div>
  );
}
function Entry({ tr, run, error, busy }) {
  const [mode, change] = useState('create');
  const choices = {
    create: tr('Pano oluştur', 'Create board'),
    join: tr('Katıl', 'Join'),
    login: tr('Giriş', 'Sign in'),
  };
  return (
    <main className="entrance">
      <section>
        <div className="team-kicker mono">{tr('EKİP PANOSU', 'SHARED WORKSPACE')}</div>
        <h1>{tr('Kim neyi üstlendi?', 'Who owns what?')}</h1>
        <p>
          {tr(
            'Görevleri paylaş, işleri sütunlar arasında taşı ve her değişikliği ekibinle takip et.',
            'Assign tasks, move cards between columns and follow every change with your team.',
          )}
        </p>
        <div className="sample" aria-hidden="true">
          {[
            tr('Tasarımı gözden geçir', 'Review the design'),
            tr('API testlerini çalıştır', 'Run API tests'),
            tr('Demoyu yayımla', 'Publish the demo'),
          ].map((v, i) => (
            <div key={i}>
              <span className="mono">0{i + 1}</span>
              <strong>{v}</strong>
              <span>
                {
                  [
                    tr('Bekliyor', 'Pending'),
                    tr('Devam ediyor', 'In progress'),
                    tr('Tamamlandı', 'Done'),
                  ][i]
                }
              </span>
            </div>
          ))}
        </div>
      </section>
      <div className="panel team-auth">
        <div className="tabs">
          {Object.entries(choices).map(([k, v]) => (
            <button key={k} aria-pressed={mode === k} onClick={() => change(k)}>
              {v}
            </button>
          ))}
        </div>
        <form
          key={mode}
          className="team-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(mode, Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          {mode === 'create' ? (
            <label>
              {tr('Pano adı', 'Board name')}
              <input
                required
                name="team"
                maxLength={40}
                placeholder={tr('Ürün lansmanı', 'Product launch')}
              />
            </label>
          ) : (
            <label>
              {mode === 'login'
                ? tr('Kişisel anahtar', 'Personal key')
                : tr('Davet kodu', 'Invitation code')}
              <input
                type="password"
                required
                name="key"
                maxLength={129}
                minLength={129}
                autoComplete="off"
              />
            </label>
          )}
          {mode !== 'login' && (
            <label>
              {tr('Takma ad', 'Alias')}
              <input required name="name" maxLength={40} autoComplete="off" placeholder="Ada" />
            </label>
          )}
          <p>
            {tr(
              'Deneme panosu 7 gün sonra silinir. Yalnızca örnek veri kullan. Her üye kendi anahtarıyla giriş yapar.',
              'Demo boards are deleted after 7 days. Use fictional data only. Each member signs in with a personal key.',
            )}
          </p>
          {error}
          <button className="button primary" disabled={busy}>
            {choices[mode]}
            <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </main>
  );
}
function App() {
  const [language, setLanguage] = useState(() =>
    new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'tr',
  );
  const tr = (a, b) => (language === 'tr' ? a : b);
  const t = (k, slots) => translate(language, k, slots);
  const [board, setBoard] = useState(null),
    [box, setBox] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [ready, init] = useState(false);
  const lock = useRef(false),
    snapshot = useRef(null);
  const show = useCallback((data) => {
    snapshot.current = data;
    setBoard(data);
  }, []);
  const run = useCallback(
    async (action, body = {}, quiet = false) => {
      if (lock.current) {
        if (!quiet) setError('busy');
        return;
      }
      lock.current = true;
      setBusy(true);
      if (!quiet) {
        setError('');
      }
      const current = snapshot.current;
      const headers = { 'content-type': 'application/json', 'x-taskflow': '1' };
      if (current) headers['x-taskflow-user'] = current.me.id;
      try {
        const r = await fetch('/api/' + action, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
          cache: 'no-store',
          signal: AbortSignal.timeout(12000),
        });
        const result = await r.json();
        if (!r.ok) {
          if (r.status === 401 && current) {
            show(null);
            setBox(null);
          }
          setError(result.error || 'invalid');
          return;
        }
        if (action === 'logout' || action === 'close') {
          show(null);
          setBox(null);
          window.history.replaceState(null, '', location.pathname);
          return;
        }
        if ('board' in result) show(result.board);
        if (action !== 'board') {
          if (result.access) setBox({ type: 'access', key: result.access });
          else if (result.invite) setBox({ type: 'invite', key: result.invite });
          else setBox(null);
        }
        if (!quiet) setError('');
      } catch {
        setError('network');
      } finally {
        lock.current = false;
        setBusy(false);
        init(true);
      }
    },
    [show],
  );
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = 'light';
  }, [language]);
  useEffect(() => {
    run('board');
  }, [run]);
  useEffect(() => {
    if (!board || box || error) return;
    const timer = setInterval(() => {
      if (!document.hidden) run('board', {}, true);
    }, 20000);
    return () => clearInterval(timer);
  }, [board, box, error, run]);
  const labels = {
    busy: tr(
      'Güncelleme sürüyor. İşlemini tekrar dene.',
      'A refresh is in progress. Retry your change.',
    ),
    stale: tr(
      'Pano değişti. Taslağın kaydedilmedi. Güncel panoyu yükleyip tekrar dene.',
      'The board changed. Your draft was not saved. Refresh and try again.',
    ),
    expired: tr(
      'Oturum, davet veya anahtar geçerli değil. Yeniden giriş yap.',
      'Session, invitation or key expired or invalid. Sign in again.',
    ),
    denied: tr('Bu işlem için yetkin yok.', 'You do not have permission.'),
    limit: tr(
      'Çok fazla istek. Bir dakika sonra tekrar dene.',
      'Too many requests. Try again in one minute.',
    ),
    network: tr(
      'Bağlantı koptu. Sonucu doğrulamak için panoyu yenile.',
      'Connection lost. Refresh to confirm the last change.',
    ),
    capacity: tr('Demo sınırına ulaşıldı.', 'Demo capacity reached.'),
    unavailable: tr(
      'Sunucuya ulaşılamıyor. Panoyu yenile.',
      'Server unavailable. Refresh the board.',
    ),
  };
  const alert = error ? (
    <p role="alert" className="team-alert">
      {labels[error] ||
        tr('İşlem yapılamadı. Alanları kontrol et.', 'Unable to continue. Check the fields.')}
    </p>
  ) : null;
  const close = () => {
    if (!busy) {
      setBox(null);
      if (error === 'stale' || error === 'network') run('board');
      else setError('');
    }
  };
  const owner = board?.me.role === 'owner',
    viewer = board?.me.role === 'viewer';
  const roles = {
    owner: tr('Yönetici', 'Owner'),
    editor: tr('Düzenleyici', 'Editor'),
    viewer: tr('İzleyici', 'Viewer'),
  };
  const actions = {
    add: tr('ekledi', 'added'),
    edit: tr('güncelledi', 'updated'),
    delete: tr('sildi', 'deleted'),
    create: tr('oluşturdu', 'created'),
    join: tr('katıldı', 'joined'),
    remove: tr('üyeyi çıkardı', 'removed'),
  };
  const top = (
    <header className="team-row team-head">
      <div className="wordmark">
        <Layers aria-hidden="true" />
        TaskFlow <span>Teams</span>
      </div>
      <div className="team-tools">
        <button className="button" onClick={() => setLanguage(tr('en', 'tr'))}>
          <Languages size={16} />
          {tr('English', 'Türkçe')}
        </button>
        {board && (
          <button className="button" disabled={busy} onClick={() => run('logout')}>
            <LogOut size={16} />
            {tr('Çıkış', 'Sign out')}
          </button>
        )}
      </div>
    </header>
  );
  if (!ready)
    return (
      <>
        {top}
        <p className="content" role="status">
          {tr('Yükleniyor…', 'Loading…')}
        </p>
      </>
    );
  if (!board)
    return (
      <>
        {top}
        <Entry {...{ tr, run, busy }} error={alert} />
      </>
    );
  const { revision, me } = board;
  const active = board.employees.filter((x) => x.isActive);
  const chosen = box?.id && board.tasks.find((x) => x.id === box.id);
  const open = (options) => {
    setError('');
    setBox({ ...options, revision });
  };
  const task = chosen || box?.preset || {};
  const change = (id, fields, rev = revision) =>
    run(id ? 'edit' : 'add', { id, task: fields, revision: rev });
  const ctx = {
    data: { ...board, teamMode: true },
    t,
    today: localDate(),
    language,
    locked: viewer || busy,
    command: (_, fields, id) => change(id, fields),
  };
  const title = {
    access: tr('Kişisel anahtarını sakla', 'Save your personal key'),
    invite: tr('Davet kodu', 'Invitation code'),
    members: tr('Ekip', 'Team'),
    events: tr('Son hareketler', 'Recent activity'),
    task: chosen ? tr('Görev ayrıntıları', 'Task details') : tr('Yeni görev', 'New task'),
    close: tr('Panoyu sil', 'Delete board'),
  };
  return (
    <>
      {top}
      <main className="content teams">
        <div className="team-row team-info">
          <span>
            {me.name} · {roles[me.role]} · {tr('Silinme', 'Expires')}{' '}
            {new Date(board.expires).toLocaleDateString(language)}
          </span>
          <div className="team-tools">
            <button className="button" onClick={() => open({ type: 'members' })}>
              <Users size={16} />
              {title.members} ({active.length})
            </button>
            <button className="button" onClick={() => open({ type: 'events' })}>
              <Activity size={16} />
              {title.events}
            </button>
            <button className="button" disabled={busy} onClick={() => run('board')}>
              <RefreshCw size={15} />
              {tr('Yenile', 'Refresh')}
            </button>
          </div>
        </div>
        {!box && alert}
        <WorkspaceContext.Provider value={ctx}>
          <OverlayContext.Provider value={open}>
            <Board
              heading={board.name}
              summary={
                board.tasks.filter((x) => x.status === 'completed').length +
                ' / ' +
                board.tasks.length +
                ' ' +
                tr('görev tamamlandı', 'tasks completed') +
                ' · ' +
                tr('20 saniyede bir güncellenir', 'Refreshes every 20 seconds')
              }
              actions={
                !viewer && (
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() => open({ type: 'task' })}
                  >
                    <Plus size={16} />
                    {title.task}
                  </button>
                )
              }
            />
          </OverlayContext.Provider>
        </WorkspaceContext.Provider>
        <footer className="team-row">
          <span className="mono">
            REV {revision} · {tr('7 günlük demo', '7-day demo')}
          </span>
          {owner && (
            <button className="button" onClick={() => open({ type: 'close' })}>
              {title.close}
            </button>
          )}
        </footer>
      </main>
      {box && (
        <Dialog title={title[box.type]} close={close}>
          {alert}
          {box.key && (
            <>
              <p>
                {box.type === 'access'
                  ? tr(
                      'Tekrar giriş için bu anahtarı güvenli bir yere kaydet. Yalnızca bir kez gösterilir. Kimseyle paylaşma.',
                      'Save this private sign-in key securely. It appears only once. Never share it.',
                    )
                  : tr(
                      'Tek kullanımlık kod 15 dakika geçerli. Yeni kod önceki daveti iptal eder.',
                      'Valid for one use within 15 minutes. A new code cancels the previous one.',
                    )}
              </p>
              <Secret value={box.key} tr={tr} />
              <button className="button primary" onClick={close}>
                {tr('Tamam', 'Done')}
              </button>
            </>
          )}
          {box.type === 'events' && (
            <ol className="team-list">
              {board.events.map((e) => (
                <li key={e.seq}>
                  <div>
                    {e.actor} · {actions[e.action]}
                    <br />
                    <strong>{e.subject}</strong>
                  </div>
                  <time>{new Date(e.recorded).toLocaleString(language)}</time>
                </li>
              ))}
            </ol>
          )}
          {box.type === 'members' && (
            <>
              <ul className="team-list">
                {active.map((p) => (
                  <li key={p.id}>
                    <span>
                      {p.firstName} · {roles[p.role]}
                    </span>
                    {owner && p.role !== 'owner' && (
                      <button
                        className="button"
                        disabled={busy}
                        onClick={() => {
                          if (
                            confirm(tr('Üyenin erişimi kaldırılsın mı?', 'Revoke member access?'))
                          )
                            run('remove', { id: p.id, revision: box.revision });
                        }}
                      >
                        {tr('Çıkar', 'Remove')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {owner && (
                <form
                  className="team-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run('invite', { role: e.currentTarget.elements.role.value });
                  }}
                >
                  <label>
                    {tr('Davet rolü', 'Invite as')}
                    <select name="role">
                      <option value="viewer">{roles.viewer}</option>
                      <option value="editor">{roles.editor}</option>
                    </select>
                  </label>
                  <button className="button primary" disabled={busy}>
                    {tr('Davet kodu oluştur', 'Create invitation')}
                  </button>
                </form>
              )}
            </>
          )}
          {box.type === 'close' && (
            <>
              <p>
                {tr(
                  'Bu pano ve tüm kayıtları ekipteki herkes için silinecek. Bu işlem geri alınamaz.',
                  'The board and its history will be permanently deleted for everyone.',
                )}
              </p>
              <button
                disabled={busy}
                className="button danger-line"
                onClick={() => run('close', { revision: box.revision })}
              >
                {tr('Kalıcı olarak sil', 'Delete permanently')}
              </button>
            </>
          )}
          {box.type === 'task' && (
            <form
              className="team-form"
              onSubmit={(e) => {
                e.preventDefault();
                const fields = Object.fromEntries(new FormData(e.currentTarget));
                if (!fields.assigneeId) fields.assigneeId = null;
                if (!fields.dueDate) fields.dueDate = null;
                change(chosen?.id, fields, box.revision);
              }}
            >
              <fieldset disabled={viewer || busy}>
                <label>
                  {tr('Görev başlığı', 'Task title')}
                  <input required name="title" maxLength={160} defaultValue={task.title} />
                </label>
                <label>
                  {tr('Açıklama', 'Description')}
                  <textarea name="description" maxLength={1500} defaultValue={task.description} />
                </label>
                <label>
                  {tr('Sorumlu', 'Assignee')}
                  <select name="assigneeId" defaultValue={task.assigneeId || ''}>
                    <option value="">{t('unassigned')}</option>
                    {active.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.firstName}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {tr('Son tarih', 'Due date')}
                  <input type="date" name="dueDate" defaultValue={task.dueDate || ''} />
                </label>
                {Object.entries({ status: statuses, priority: priorities }).map(([key, items]) => (
                  <label key={key}>
                    {t(key)}
                    <select
                      name={key}
                      defaultValue={task[key] ?? (key === 'status' ? 'pending' : 'medium')}
                    >
                      {items.map((v) => (
                        <option key={v} value={v}>
                          {t(v)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </fieldset>
              {!viewer && (
                <div className="team-row">
                  <button className="button primary" disabled={busy}>
                    {tr('Kaydet', 'Save')}
                  </button>
                  {chosen && (
                    <button
                      type="button"
                      className="button danger-line"
                      disabled={busy}
                      onClick={() => {
                        if (confirm(tr('Görev silinsin mi?', 'Delete this task?')))
                          run('delete', { id: task.id, revision: box.revision });
                      }}
                    >
                      {tr('Sil', 'Delete')}
                    </button>
                  )}
                </div>
              )}
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
