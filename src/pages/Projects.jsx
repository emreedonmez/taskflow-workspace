import { Link } from 'react-router-dom';
import { projectHref } from '../app/projectHref.js';
import { ArrowLeft, ArrowRight, Folder, Pencil, Plus } from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { useOverlay } from '../context/Overlay.jsx';
import { projectTasks, summarize } from '../domain/selectors.js';
import { formatDate } from '../i18n/messages.js';
import { Avatar, Badge, Empty, PageHeading, Progress } from '../components/ui.jsx';
import { TaskTable } from './Tasks.jsx';

export default function Projects() {
  const { data, today, t, locked } = useWorkspace();
  const open = useOverlay();
  return (
    <>
      <PageHeading
        title={t('projects')}
        description={t('projectIntro')}
        actions={
          <button
            type="button"
            className="button"
            disabled={locked}
            onClick={() => open({ type: 'project' })}
          >
            <Plus size={17} aria-hidden="true" />
            {t('newProject')}
          </button>
        }
      />
      <p className="collection-count mono muted">
        {t('projectCount', { n: data.projects.length })}
      </p>
      {data.projects.length ? (
        <div className="project-grid">
          {data.projects.map((project) => {
            const { total, completed, rate } = summarize(
              projectTasks(data.tasks, project.id),
              today,
            );
            return (
              <article className="panel project-card" key={project.id}>
                <div className="project-card-top">
                  <span className={'project-icon color-' + (project.color ?? 'stone')}>
                    <Folder size={22} aria-hidden="true" />
                  </span>
                  <Badge value={project.status} />
                </div>
                <h2>
                  <Link to={projectHref(project.id)}>{project.name}</Link>
                </h2>
                <p className="description muted">{project.description || t('noDescription')}</p>
                <div className="project-card-progress">
                  <span className="muted">{t('completionCaption', { completed, total })}</span>
                  <Progress value={rate} label={project.name + ' ' + t('rate')} />
                </div>
                <Link
                  className="text-link"
                  to={projectHref(project.id)}
                  aria-label={project.name + ' · ' + t('details')}
                >
                  {t('details')} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="panel">
          <Empty title={t('noProjects')} />
        </div>
      )}
    </>
  );
}

export function ProjectDetail({ projectId }) {
  const { data, today, t, language, locked } = useWorkspace();
  const open = useOverlay();
  const project = data.projects.find((record) => record.id === projectId);
  const back = (
    <Link className="text-link breadcrumb" to="/projects">
      <ArrowLeft size={16} aria-hidden="true" />
      {t('projects')}
    </Link>
  );

  if (!project)
    return (
      <PageHeading title={t('projectMissing')} description={t('notFoundHelp')} eyebrow={back} />
    );
  const tasks = projectTasks(data.tasks, projectId);
  const counts = summarize(tasks, today);
  const members = new Set(tasks.map((task) => task.assigneeId));
  const active = project.status !== 'archived';
  return (
    <>
      <PageHeading
        title={project.name}
        eyebrow={back}
        actions={
          <>
            <button
              type="button"
              className="button"
              disabled={locked}
              onClick={() => open({ type: 'project', id: projectId })}
            >
              <Pencil size={16} aria-hidden="true" />
              {t('editProject')}
            </button>
            {active && (
              <button
                type="button"
                className="button primary"
                disabled={locked}
                onClick={() => open({ type: 'task', preset: { projectId } })}
              >
                <Plus size={16} aria-hidden="true" />
                {t('newTask')}
              </button>
            )}
          </>
        }
      />
      <div className="project-detail-grid">
        <section className="panel project-profile">
          <div className="panel-heading">
            <h2>{t('details')}</h2>
            <Badge value={project.status} />
          </div>
          <p className="description">{project.description || t('noDescription')}</p>
          <dl className="record-facts">
            <div>
              <dt>{t('startDate')}</dt>
              <dd>{formatDate(project.startDate, language, { year: 'numeric' })}</dd>
            </div>
            <div>
              <dt>{t('dueDate')}</dt>
              <dd>{formatDate(project.dueDate, language, { year: 'numeric' })}</dd>
            </div>
          </dl>
          <h3>{t('projectMembers')}</h3>
          {data.employees.some((member) => members.has(member.id)) ? (
            <ul className="member-list">
              {data.employees
                .filter((member) => members.has(member.id))
                .map((member) => (
                  <li key={member.id}>
                    <Avatar person={member} showName />
                  </li>
                ))}
            </ul>
          ) : (
            <p className="muted">{t('noAssigned')}</p>
          )}
        </section>
        <section className="panel project-stats">
          <div className="panel-heading">
            <h2>{t('projectProgress')}</h2>
          </div>
          <dl className="project-counts">
            {['pending', 'in_progress', 'completed', 'overdue'].map((status) => (
              <div key={status}>
                <dt>{t(status)}</dt>
                <dd className="mono">{counts[status]}</dd>
              </div>
            ))}
          </dl>
          <Progress value={counts.rate} label={t('rate')} />
          <p className="muted">
            {t('completionCaption', { completed: counts.completed, total: counts.total })}
          </p>
        </section>
      </div>
      <section className="panel tasks-panel">
        <div className="panel-heading">
          <h2>{t('linkedTasks')}</h2>
          <Link className="text-link" to={'/tasks?projectId=' + project.id}>
            {t('viewTasks')}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        {tasks.length ? (
          <TaskTable tasks={tasks.slice(0, 12)} hideProject />
        ) : (
          <Empty title={t('noTasks')} />
        )}
      </section>
    </>
  );
}
