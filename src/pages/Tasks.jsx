import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Search,
  SlidersHorizontal,
  List,
  Columns3,
  CalendarDays,
} from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { useOverlay } from '../context/Overlay.jsx';
import { priorities, statuses } from '../domain/schema.js';
import { displayId, filterTasks, fullName, isOverdue } from '../domain/selectors.js';
import { formatDate } from '../i18n/messages.js';
import {
  Avatar,
  Badge,
  Empty,
  IconButton,
  PageHeading,
  ProjectLabel,
  Select,
} from '../components/ui.jsx';

const pageSize = 12;
const fields = ['q', 'status', 'priority', 'projectId', 'assigneeId', 'overdue', 'sort'];
const sorts = ['createdAt', 'updatedAt', 'dueDate', 'title', 'priority'];

export function useTaskFilters() {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(fields.map((key) => [key, params.get(key) ?? '']));
  function setFilter(key, value, replace = false) {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace, preventScrollReset: true });
  }
  return {
    filters,
    setFilter,
    clear: () => setParams({}, { preventScrollReset: true }),
    page: Math.max(1, Number.parseInt(params.get('page'), 10) || 1),
    query: params.toString(),
  };
}

export function TaskViewLinks({ query = '', active }) {
  const { t } = useWorkspace();
  return (
    <nav className="view-switch" aria-label={t('view')}>
      {[
        ['listView', '/tasks', List],
        ['boardView', '/board', Columns3],
      ].map(([name, path, Icon]) => (
        <Link
          key={name}
          to={path + (query ? '?' + query : '')}
          aria-current={active === name ? 'page' : undefined}
        >
          <Icon size={16} aria-hidden="true" />
          {t(name)}
        </Link>
      ))}
    </nav>
  );
}

export function TaskFilters({ control, board = false }) {
  const { data, t } = useWorkspace();
  const { filters, setFilter, clear } = control;
  const [expanded, setExpanded] = useState(false);
  const opts = (keys) => keys.map((key) => [key, t(key)]);
  const selector = (id, options, all = true) => (
    <div className="filter-field" key={id}>
      <label htmlFor={'filter-' + id}>{t(id)}</label>
      <Select
        id={'filter-' + id}
        value={filters[id]}
        onChange={(event) => setFilter(id, event.target.value)}
      >
        {all && <option value="">{t('all')}</option>}
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </Select>
    </div>
  );
  const hasFilters = fields.some((field) => Boolean(filters[field]));
  return (
    <div className="filter-toolbar">
      <div className="filter-search">
        <label className="search-field">
          <span className="sr-only">{t('search')}</span>
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={filters.q}
            onChange={(event) => setFilter('q', event.target.value, true)}
            placeholder={t('search')}
          />
        </label>
        <button
          type="button"
          className="button filter-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          {t('filters')}
        </button>
      </div>
      <div className={'filter-controls' + (expanded ? ' filters-expanded' : '')}>
        {!board && selector('status', opts(statuses))}
        {selector('priority', opts(priorities))}
        {!data.teamMode &&
          selector('projectId', [
            ['none', t('noProject')],
            ...data.projects.map((project) => [project.id, project.name]),
          ])}
        {selector('assigneeId', [
          ['none', t('unassigned')],
          ...data.employees.map((person) => [person.id, fullName(person)]),
        ])}
        {selector('overdue', [['yes', t('overdue')]])}
        {selector('sort', [['', t('createdAt')], ...opts(sorts.slice(1))], false)}
        {hasFilters && (
          <button className="button subtle" type="button" onClick={clear}>
            {t('clear')}
          </button>
        )}
      </div>
    </div>
  );
}

export function TaskTable({ tasks, hideProject = false }) {
  const { data, t, language, today } = useWorkspace();
  const open = useOverlay();
  const projectMap = new Map(data.projects.map((project) => [project.id, project]));
  const people = new Map(data.employees.map((person) => [person.id, person]));
  const headers = [
    'task',
    'status',
    'priority',
    ...(!hideProject ? ['project'] : []),
    'assignee',
    'dueDate',
    'actions',
  ];
  return (
    <div className="table-shell">
      <table className="task-table" role="table">
        <thead role="rowgroup">
          <tr role="row">
            {headers.map((key) => (
              <th scope="col" role="columnheader" key={key}>
                <span className={key === 'actions' ? 'sr-only' : undefined}>{t(key)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {tasks.map((task) => {
            const view = () => open({ type: 'task', id: task.id, mode: 'view' });
            return (
              <tr role="row" key={task.id}>
                <td role="cell" className="task-name">
                  <button className="task-title" type="button" onClick={view}>
                    <span className="mono muted">{displayId(task.number)}</span>
                    <span>{task.title}</span>
                  </button>
                </td>
                <td role="cell" className="task-status">
                  <Badge value={task.status} />
                </td>
                <td role="cell" className="task-priority">
                  <Badge value={task.priority} priority />
                </td>
                {!hideProject && (
                  <td role="cell" className="task-project">
                    <ProjectLabel project={projectMap.get(task.projectId)} />
                  </td>
                )}
                <td role="cell" className="task-person">
                  <Avatar person={people.get(task.assigneeId)} showName />
                </td>
                <td
                  role="cell"
                  className={'task-due ' + (isOverdue(task, today) ? 'late' : 'muted')}
                >
                  <span className="inline-icon">
                    <CalendarDays size={14} aria-hidden="true" />
                    {formatDate(task.dueDate, language)}
                    {isOverdue(task, today) && <span className="sr-only"> {t('overdue')}</span>}
                  </span>
                </td>
                <td role="cell" className="task-action">
                  <IconButton
                    icon={ArrowUpRight}
                    label={t('openTask', { task: displayId(task.number) })}
                    onClick={view}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Tasks() {
  const { data, t, language, today, locked } = useWorkspace();
  const open = useOverlay();
  const control = useTaskFilters();
  const matches = filterTasks(data.tasks, control.filters, language, today);
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(control.page, pages);
  const resultRef = 'task-results';
  useEffect(() => {
    if (control.page > pages) {
      control.setFilter('page', pages > 1 ? String(pages) : '', true);
    }
  }, [control, pages]);
  return (
    <>
      <PageHeading
        title={t('tasks')}
        description={t('taskIntro')}
        actions={<TaskViewLinks query={control.query} active="listView" />}
      />
      <section className="panel tasks-panel" aria-label={t('tasks')}>
        <TaskFilters control={control} />
        <div className="table-toolbar">
          <span className="mono muted" id={resultRef} role="status">
            {t('resultCount', { n: matches.length })}
          </span>
        </div>
        {matches.length ? (
          <TaskTable tasks={matches.slice((page - 1) * pageSize, page * pageSize)} />
        ) : (
          <Empty
            title={data.tasks.length ? t('noResults') : t('noTasks')}
            description={data.tasks.length ? t('clearHint') : undefined}
            action={
              data.tasks.length ? (
                <button type="button" className="button" onClick={control.clear}>
                  {t('clear')}
                </button>
              ) : (
                <button
                  type="button"
                  className="button primary"
                  disabled={locked}
                  onClick={() => open({ type: 'task' })}
                >
                  <Plus size={16} aria-hidden="true" />
                  {t('newTask')}
                </button>
              )
            }
          />
        )}
        {pages > 1 && (
          <nav className="pagination" aria-label={t('tasks')}>
            <IconButton
              icon={ArrowLeft}
              label={t('previous')}
              disabled={page === 1}
              onClick={() => control.setFilter('page', page === 2 ? '' : String(page - 1))}
            />
            <span className="mono">{t('page', { current: page, total: pages })}</span>
            <IconButton
              icon={ArrowRight}
              label={t('next')}
              disabled={page === pages}
              onClick={() => control.setFilter('page', String(page + 1))}
            />
          </nav>
        )}
      </section>
    </>
  );
}
