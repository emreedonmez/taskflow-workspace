import { Link } from 'react-router-dom';
import { projectHref } from '../app/projectHref.js';
import { Pie, PieChart, ResponsiveContainer } from 'recharts';
import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  CircleCheck,
  CircleDot,
  Clock3,
  ListChecks,
  Plus,
} from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { useOverlay } from '../context/Overlay.jsx';
import { displayId, filterTasks, projectTasks, summarize } from '../domain/selectors.js';
import { formatDate } from '../i18n/messages.js';
import { Empty, PageHeading, Progress, ProjectLabel } from '../components/ui.jsx';

const metrics = [
  ['total', ListChecks, ''],
  ['pending', Clock3, '?status=pending'],
  ['in_progress', CircleDot, '?status=in_progress'],
  ['completed', CircleCheck, '?status=completed'],
  ['overdue', CalendarDays, '?overdue=yes'],
];
const slices = ['completed', 'in_progress', 'pending'];

export default function Overview() {
  const { data, today, t, language, locked } = useWorkspace();
  const open = useOverlay();
  const counts = summarize(data.tasks, today);
  const upcoming = filterTasks(
    data.tasks.filter((task) => task.status !== 'completed' && task.dueDate >= today),
    { sort: 'dueDate' },
    language,
    today,
  ).slice(0, 5);
  const chart = slices.map((status) => ({
    value: counts[status],
    fill: 'var(--chart-' + status + ')',
  }));
  const format = new Intl.NumberFormat(language);
  const openTask = (id) => open({ type: 'task', id, mode: 'view' });

  return (
    <>
      <PageHeading
        title={t('overview')}
        description={t('overviewIntro')}
        actions={
          <div className="date-stamp">
            <CalendarDays size={16} aria-hidden="true" />
            <time dateTime={today}>
              {formatDate(today, language, { weekday: 'long', month: 'long', year: 'numeric' })}
            </time>
          </div>
        }
      />
      <section className="metric-strip" aria-label={t('tasks')}>
        {metrics.map(([status, Icon, query]) => (
          <Link to={'/tasks' + query} className={'metric metric-' + status} key={status}>
            <span className="metric-label">
              <Icon size={17} aria-hidden="true" />
              {t(status)}
            </span>
            <span className="metric-number">{format.format(counts[status])}</span>
            <ArrowDownRight className="metric-arrow" size={16} aria-hidden="true" />
          </Link>
        ))}
      </section>

      <div className="overview-grid">
        <section className="status-panel panel" aria-labelledby="status-heading">
          <div className="panel-heading">
            <h2 id="status-heading">{t('statuses')}</h2>
          </div>
          <div className="status-content">
            <div className="status-ring">
              <div className="ring-chart" aria-hidden="true" inert>
                {counts.total ? (
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                    initialDimension={{ width: 170, height: 170 }}
                  >
                    <PieChart accessibilityLayer={false}>
                      <Pie
                        data={chart}
                        dataKey="value"
                        innerRadius="74%"
                        outerRadius="99%"
                        startAngle={90}
                        endAngle={-270}
                        paddingAngle={slices.filter((status) => counts[status]).length > 1 ? 4 : 0}
                        stroke="none"
                        isAnimationActive={false}
                        rootTabIndex={-1}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="ring-empty" />
                )}
              </div>
              <div className="ring-label">
                <strong>{format.format(counts.rate)}%</strong>
                <span>{t('rate')}</span>
              </div>
            </div>
            <ul className="chart-legend">
              {slices.map((status) => (
                <li key={status}>
                  <span className={'swatch swatch-' + status} aria-hidden="true" />
                  <span>{t(status)}</span>
                  <strong className="mono">{format.format(counts[status])}</strong>
                </li>
              ))}
            </ul>
          </div>
          <p className="completion-caption">
            {t('completionCaption', {
              completed: format.format(counts.completed),
              total: format.format(counts.total),
            })}
          </p>
        </section>
        <section className="panel progress-panel" aria-labelledby="project-heading">
          <div className="panel-heading">
            <h2 id="project-heading">{t('projectProgress')}</h2>
            <Link className="text-link" to="/projects">
              {t('allProjects')}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          {data.projects.length ? (
            <ul className="project-progress-list">
              {data.projects.slice(0, 4).map((project) => {
                const { completed, total, rate } = summarize(
                  projectTasks(data.tasks, project.id),
                  today,
                );
                return (
                  <li key={project.id}>
                    <div className="progress-label">
                      <Link to={projectHref(project.id)}>
                        <ProjectLabel project={project} />
                      </Link>
                      <span
                        className="mono muted"
                        aria-label={t('completionCaption', { completed, total })}
                      >
                        {completed}/{total}
                      </span>
                    </div>
                    <Progress value={rate} label={project.name + ' ' + t('rate')} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title={t('noProjects')} />
          )}
        </section>
        <section className="panel upcoming-panel" aria-labelledby="deadline-heading">
          <div className="panel-heading">
            <h2 id="deadline-heading">{t('deadlines')}</h2>
            <Link className="text-link" to="/tasks?sort=dueDate">
              {t('viewTasks')}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          {upcoming.length ? (
            <ul className="overview-list">
              {upcoming.map((task) => {
                const project = data.projects.find((item) => item.id === task.projectId);
                return (
                  <li key={task.id}>
                    <span className={'deadline-icon color-' + (project?.color ?? 'stone')}>
                      <CalendarDays size={17} aria-hidden="true" />
                    </span>
                    <div className="summary-line">
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => openTask(task.id)}
                      >
                        {task.title}
                      </button>
                      <span className="muted">{project?.name ?? t('noProject')}</span>
                    </div>
                    <time className="deadline-date mono" dateTime={task.dueDate}>
                      {task.dueDate === today ? t('today') : formatDate(task.dueDate, language)}
                    </time>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty
              title={t('noDeadlines')}
              action={
                <button
                  className="button"
                  type="button"
                  disabled={locked}
                  onClick={() => open({ type: 'task' })}
                >
                  <Plus size={16} aria-hidden="true" />
                  {t('newTask')}
                </button>
              }
            />
          )}
        </section>
        <section className="panel activity-panel" aria-labelledby="activity-heading">
          <div className="panel-heading">
            <h2 id="activity-heading">{t('activity')}</h2>
          </div>
          {data.activities.length ? (
            <ul className="overview-list activity-list">
              {data.activities.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <span className="activity-point" aria-hidden="true" />
                  <div className="summary-line">
                    {item.taskId ? (
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => openTask(item.taskId)}
                      >
                        {item.title}
                      </button>
                    ) : (
                      <strong>{item.title}</strong>
                    )}
                    <span className="muted">
                      {t('act_' + item.kind)}{' '}
                      <span className="mono">{displayId(item.taskNumber)}</span>
                    </span>
                  </div>
                  <time className="mono muted" dateTime={item.createdAt}>
                    {formatDate(item.createdAt, language)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={t('noActivity')} />
          )}
        </section>
      </div>
    </>
  );
}
