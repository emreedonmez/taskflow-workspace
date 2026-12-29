import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useMatch } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Columns3,
  Folder,
  HardDrive,
  LayoutDashboard,
  ListChecks,
  Menu,
  Plus,
  Settings2,
  UsersRound,
} from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { OverlayProvider, useOverlay } from '../context/Overlay.jsx';
import { IconButton, Modal, PageHeading } from '../components/ui.jsx';
import { downloadFile } from '../storage/workspaceStorage.js';

const Overview = lazy(() => import('../pages/Overview.jsx'));
const Tasks = lazy(() => import('../pages/Tasks.jsx'));
const Board = lazy(() => import('../pages/Board.jsx'));
const Projects = lazy(() => import('../pages/Projects.jsx'));
const ProjectDetail = lazy(() =>
  import('../pages/Projects.jsx').then((module) => ({ default: module.ProjectDetail })),
);
const Team = lazy(() => import('../pages/Team.jsx'));
const Settings = lazy(() => import('../pages/Settings.jsx'));

const links = [
  ['overview', '/', LayoutDashboard],
  ['tasks', '/tasks', ListChecks],
  ['board', '/board', Columns3],
  ['projects', '/projects', Folder],
  ['team', '/team', UsersRound],
  ['settings', '/settings', Settings2],
];

function Brand({ onClick }) {
  return (
    <Link className="brand" to="/" onClick={onClick}>
      <img src={import.meta.env.BASE_URL + 'favicon.svg'} width="34" height="34" alt="" />
      <span>
        <strong>TaskFlow</strong>
        <small>Workspace</small>
      </span>
    </Link>
  );
}

function Navigation({ onNavigate }) {
  const { t } = useWorkspace();
  return (
    <nav className="main-nav" aria-label={t('navigation')}>
      {links.map(([label, to, Icon]) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}>
          <Icon size={18} aria-hidden="true" />
          <span>{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function NotFound() {
  const { t } = useWorkspace();
  return (
    <PageHeading
      title={t('notFound')}
      description={t('notFoundHelp')}
      actions={
        <Link className="button" to="/">
          {t('goOverview')}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      }
    />
  );
}

function Toast({ toast }) {
  const { t } = useWorkspace();
  const [hiddenId, setHiddenId] = useState(null);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setHiddenId(toast.id), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return (
    <div className="toast-slot" role="status" aria-atomic="true">
      {toast && toast.id !== hiddenId && (
        <div className="toast">
          <Check size={17} aria-hidden="true" />
          {t(toast.message)}
        </div>
      )}
    </div>
  );
}

function Shell() {
  const { data, t, toast, storageError, locked, memory, recoveryRaw } = useWorkspace();
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, '') || '/';
  const open = useOverlay();
  const [menu, setMenu] = useState(false);
  const route =
    links.find(([, to]) => to === pathname) ??
    (pathname.startsWith('/projects/') ? links[3] : null);
  const label = t(route?.[0] ?? 'notFound');
  const detail = useMatch('/projects/:projectId');
  const projectId =
    pathname === '/projects'
      ? new URLSearchParams(location.search).get('project')
      : detail?.params.projectId;
  const project = projectId && data.projects.find((item) => item.id === projectId);
  const view = projectId ? '/projects/' + projectId : pathname;
  const oldPath = useRef(view);
  const main = useRef(null);
  useEffect(() => {
    document.title = (project?.name ?? label) + ' | TaskFlow Workspace';
    if (oldPath.current !== view) {
      oldPath.current = view;
      main.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [view, label, project?.name]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#content">
        {t('skip')}
      </a>
      <aside className="sidebar">
        <Brand />
        <Navigation />
        <div className="sidebar-footer">
          <div className="local-icon">
            <HardDrive size={15} aria-hidden="true" />
          </div>
          <span>{t('localWorkspace')}</span>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="desktop-crumb">
            <span>{t('workspace')}</span>
            <span aria-hidden="true">/</span>
            <strong>{label}</strong>
          </div>
          <div className="mobile-header">
            <IconButton icon={Menu} label={t('menu')} onClick={() => setMenu(true)} />
            <Brand />
          </div>
          <button
            type="button"
            className="button primary new-task"
            disabled={locked}
            onClick={() => open({ type: 'task' })}
          >
            <Plus size={18} aria-hidden="true" />
            <span>{t('newTask')}</span>
          </button>
        </header>
        <main ref={main} id="content" tabIndex="-1" className="content">
          {(memory || storageError) && (
            <div className="storage-notice" role="alert">
              <AlertTriangle size={19} aria-hidden="true" />
              <div>
                {memory && <p>{t('memoryMode')}</p>}
                {storageError && storageError !== 'memoryMode' && <p>{t(storageError)}</p>}
                {locked && <p>{t('recover')}</p>}
                {locked && (
                  <div className="recovery-controls">
                    <button
                      type="button"
                      className="button"
                      onClick={() =>
                        downloadFile(
                          recoveryRaw,
                          'taskflow-storage-recovery.json',
                          'application/json',
                        )
                      }
                    >
                      {t('downloadRaw')}
                    </button>
                    <Link to="/settings" className="text-link">
                      {t('settings')}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
          <Suspense
            fallback={
              <p role="status" className="muted route-loading">
                {t('loadingPage')}
              </p>
            }
          >
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/board" element={<Board />} />
              <Route
                path="/projects"
                element={projectId ? <ProjectDetail projectId={projectId} /> : <Projects />}
              />
              <Route
                path="/projects/:projectId"
                element={<ProjectDetail projectId={projectId} />}
              />
              <Route path="/team" element={<Team />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <Toast toast={toast} />
      {menu && (
        <Modal title={t('navigation')} onClose={() => setMenu(false)} variant="nav-modal">
          <Navigation onNavigate={() => setMenu(false)} />
        </Modal>
      )}
    </div>
  );
}

export default function App() {
  return (
    <OverlayProvider>
      <Shell />
    </OverlayProvider>
  );
}
