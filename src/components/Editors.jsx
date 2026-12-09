import { useState } from 'react';
import { CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { limits, priorities, projectColors, projectStatuses, statuses } from '../domain/schema.js';
import { displayId, fullName } from '../domain/selectors.js';
import { formatDate } from '../i18n/messages.js';
import {
  Avatar,
  Badge,
  ConfirmBody,
  Empty,
  ErrorMessage,
  Field,
  Modal,
  ProjectLabel,
} from './ui.jsx';

const configs = {
  task: {
    collection: 'tasks',
    title: 'newTask',
    edit: 'editTask',
    defaults: {
      title: '',
      description: '',
      status: 'pending',
      priority: 'medium',
      projectId: null,
      assigneeId: null,
      dueDate: null,
    },
  },
  project: {
    collection: 'projects',
    title: 'newProject',
    edit: 'editProject',
    defaults: {
      name: '',
      description: '',
      status: 'planned',
      color: null,
      startDate: null,
      dueDate: null,
    },
  },
  employee: {
    collection: 'employees',
    title: 'newEmployee',
    edit: 'editEmployee',
    defaults: {
      firstName: '',
      lastName: '',
      email: '',
      department: '',
      jobTitle: '',
      isActive: true,
    },
  },
};

function RecordFields({ type, current, form, setValue, error }) {
  const { data, t } = useWorkspace();
  const opts = (keys) => keys.map((key) => [key, t(key)]);
  const field = (name, props = {}) => (
    <Field
      key={name}
      name={name}
      value={form[name]}
      onChange={setValue}
      errors={error?.fields ?? {}}
      limit={limits[name]}
      {...props}
    />
  );
  if (type === 'task')
    return (
      <>
        {field('title', { required: true, first: true })}
        {field('description', { type: 'textarea' })}
        {field('status', { options: opts(statuses) })}
        {field('priority', { options: opts(priorities) })}
        {field('projectId', {
          options: [
            ['', t('noProject')],
            ...data.projects
              .filter((record) => record.status !== 'archived' || record.id === current?.projectId)
              .map((record) => [record.id, record.name]),
          ],
        })}
        {field('assigneeId', {
          options: [
            ['', t('unassigned')],
            ...data.employees
              .filter((record) => record.isActive || record.id === current?.assigneeId)
              .map((record) => [record.id, fullName(record)]),
          ],
        })}
        {field('dueDate', { type: 'date' })}
      </>
    );
  if (type === 'project')
    return (
      <>
        {field('name', { required: true, first: true })}
        {field('description', { type: 'textarea' })}
        {field('status', { options: opts(projectStatuses) })}
        {field('color', { options: [['', t('none')], ...opts(projectColors)] })}
        {field('startDate', { type: 'date' })}
        {field('dueDate', { type: 'date' })}
      </>
    );
  return (
    <>
      {field('firstName', { limit: limits.person, required: true, first: true })}
      {field('lastName', { limit: limits.person, required: true })}
      {field('email', { type: 'email', required: true })}
      {field('department')}
      {field('jobTitle')}
      {field('isActive', { type: 'checkbox' })}
    </>
  );
}

function TaskDetails({ item }) {
  const { data, language, t } = useWorkspace();
  const labels = [
    ['status', <Badge value={item.status} />],
    ['priority', <Badge priority value={item.priority} />],
    [
      'project',
      <ProjectLabel project={data.projects.find((record) => record.id === item.projectId)} />,
    ],
    [
      'assignee',
      <Avatar person={data.employees.find((record) => record.id === item.assigneeId)} showName />,
    ],
    [
      'dueDate',
      <span className="inline-icon">
        <CalendarDays size={15} aria-hidden="true" />
        {formatDate(item.dueDate, language)}
      </span>,
    ],
    ['createdAt', formatDate(item.createdAt, language, { year: 'numeric' })],
    ['updatedAt', formatDate(item.updatedAt, language, { year: 'numeric' })],
  ];
  if (item.completedAt)
    labels.push(['completedAt', formatDate(item.completedAt, language, { year: 'numeric' })]);
  return (
    <div className="detail-content">
      <span className="mono muted">{displayId(item.number)}</span>
      <h3>{item.title}</h3>
      <p className="description">{item.description || t('noDescription')}</p>
      <dl className="record-facts">
        {labels.map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Editor({ overlay, onClose }) {
  const { data, t, command, locked } = useWorkspace();
  const { type, id, preset } = overlay;
  const config = configs[type];
  const item = data[config.collection].find((record) => record.id === id);
  const [mode, setMode] = useState(overlay.mode ?? 'edit');
  const [form, setForm] = useState(() => ({ ...config.defaults, ...item, ...preset }));
  const [error, setError] = useState(null);
  const [priorMode, setPriorMode] = useState('edit');
  const label = item?.title ?? item?.name ?? (item && fullName(item));
  const title =
    mode === 'delete'
      ? t('deleteRecord', { record: label })
      : mode === 'view'
        ? t('taskDetails')
        : t(id ? config.edit : config.title);

  function changeMode(next) {
    setError(null);
    setMode(next);
  }
  function save(event) {
    event.preventDefault();
    try {
      command(type + '.save', form, id);
      onClose();
    } catch (problem) {
      setError(problem);
      const formElement = event.currentTarget;
      if (Object.keys(problem.fields ?? {}).length) {
        formElement.elements.namedItem(Object.keys(problem.fields)[0])?.focus();
      }
    }
  }
  function remove() {
    try {
      command(type + '.delete', {}, id);
      onClose();
    } catch (problem) {
      setError(problem);
    }
  }
  function closeStep() {
    if (mode === 'delete') changeMode(priorMode);
    else onClose();
  }
  function askDelete() {
    setPriorMode(mode);
    changeMode('delete');
  }
  return (
    <Modal
      title={title}
      onClose={closeStep}
      variant={id && type === 'task' ? 'drawer' : ''}
      step={mode}
    >
      {id && !item ? (
        <Empty title={t('missingRecord')} />
      ) : mode === 'delete' ? (
        <ConfirmBody
          text={t('deleteHelp')}
          error={error?.code}
          onCancel={closeStep}
          onConfirm={remove}
          label={t('delete')}
        />
      ) : mode === 'view' ? (
        <>
          <TaskDetails item={item} />
          <footer className="modal-actions">
            <button
              className="button danger-line"
              type="button"
              disabled={locked}
              onClick={askDelete}
            >
              <Trash2 size={16} aria-hidden="true" />
              {t('delete')}
            </button>
            <button
              className="button primary"
              type="button"
              disabled={locked}
              onClick={() => changeMode('edit')}
            >
              <Pencil size={16} aria-hidden="true" />
              {t('edit')}
            </button>
          </footer>
        </>
      ) : (
        <form onSubmit={save} noValidate>
          <div className="fields">
            <RecordFields
              type={type}
              current={item}
              form={form}
              error={error}
              setValue={(name, value) => {
                setForm((current) => ({ ...current, [name]: value }));
                if (error) setError(null);
              }}
            />
          </div>
          <ErrorMessage>{error && t(error.code)}</ErrorMessage>
          <footer className="modal-actions">
            {id && (
              <button
                className="button danger-line delete-editor"
                type="button"
                disabled={locked}
                onClick={askDelete}
              >
                <Trash2 size={16} aria-hidden="true" />
                {t('delete')}
              </button>
            )}
            <button
              className="button"
              type="button"
              onClick={() => (overlay.mode === 'view' ? changeMode('view') : onClose())}
            >
              {t('cancel')}
            </button>
            <button className="button primary" disabled={locked} type="submit">
              {t('save')}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );
}
