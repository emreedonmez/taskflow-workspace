import {
  employeeInput,
  maxActivities,
  maxRecords,
  projectInput,
  settingsSchema,
  taskInput,
} from './schema.js';

/** @typedef {import('zod').infer<typeof import('./schema.js').workspaceSchema>} WorkspaceState */

export class WorkspaceError extends Error {
  constructor(code, fields = {}) {
    super(code);
    this.code = code;
    this.fields = fields;
  }
}

export const defaultSettings = { language: 'tr', theme: 'system' };

/** @returns {WorkspaceState} */
export function emptyWorkspace(settings = defaultSettings) {
  return {
    schemaVersion: 1,
    tasks: [],
    projects: [],
    employees: [],
    activities: [],
    settings: { ...settings },
    nextTaskSequence: 1,
  };
}

export function randomId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

function parseForm(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields = Object.fromEntries(
    result.error.issues.map((issue) => [
      issue.path[0],
      ['required', 'tooLong', 'invalidDate', 'invalidEmail'].includes(issue.message)
        ? issue.message
        : 'invalidField',
    ]),
  );
  throw new WorkspaceError('invalidForm', fields);
}

const definitions = {
  task: {
    collection: 'tasks',
    schema: taskInput,
    defaults: {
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
    schema: projectInput,
    defaults: { description: '', status: 'planned', color: null, startDate: null, dueDate: null },
  },
  employee: {
    collection: 'employees',
    schema: employeeInput,
    defaults: { department: '', jobTitle: '', isActive: true },
  },
};

function validateRecord(state, type, values, prior) {
  if (type === 'task') {
    for (const [field, collection] of [
      ['projectId', 'projects'],
      ['assigneeId', 'employees'],
    ]) {
      const id = values[field];
      if (id === null) continue;
      const reference = state[collection].find((record) => record.id === id);
      if (!reference) throw new WorkspaceError('invalidForm', { [field]: 'unknownRelation' });
      if (
        prior?.[field] !== id &&
        (reference.status === 'archived' || reference.isActive === false)
      ) {
        throw new WorkspaceError('invalidForm', { [field]: 'assignmentUnavailable' });
      }
    }
  }
  if (
    type === 'project' &&
    values.startDate &&
    values.dueDate &&
    values.startDate > values.dueDate
  ) {
    throw new WorkspaceError('invalidForm', { dueDate: 'dateOrder' });
  }
  if (
    type === 'employee' &&
    state.employees.some(({ id, email }) => id !== prior?.id && email === values.email)
  ) {
    throw new WorkspaceError('invalidForm', { email: 'duplicateEmail' });
  }
}

function taskActivity(task, kind, now, uuid) {
  return {
    id: uuid(),
    taskId: kind === 'deleted' ? null : task.id,
    taskNumber: task.number,
    title: task.title,
    kind,
    createdAt: now,
  };
}

function changeKinds(values, prior) {
  if (!prior) return ['created'];
  const changes = [];
  const tracked = {
    status: 'status',
    priority: 'priority',
    assigneeId: 'assignment',
    projectId: 'project',
  };
  for (const [field, kind] of Object.entries(tracked)) {
    if (values[field] !== prior[field]) changes.push(kind);
  }
  if (['title', 'description', 'dueDate'].some((field) => values[field] !== prior[field]))
    changes.push('edited');
  return changes;
}

/** Apply a workspace mutation without accessing the clock, storage, or browser state. */
export function applyCommand(state, { kind, input = {}, id, now, uuid }) {
  if (kind === 'settings.save') {
    return { ...state, settings: parseForm(settingsSchema, { ...state.settings, ...input }) };
  }
  const [type, action] = kind.split('.');
  const definition = Object.hasOwn(definitions, type) ? definitions[type] : null;
  if (!definition || !['save', 'delete'].includes(action)) throw new WorkspaceError('invalidForm');
  const { collection, schema, defaults } = definition;
  const records = state[collection];
  const prior = records.find((record) => record.id === id);
  if ((id || action === 'delete') && !prior) throw new WorkspaceError('missingRecord');

  if (action === 'delete') {
    if (type === 'project' && state.tasks.some((task) => task.projectId === id))
      throw new WorkspaceError('projectConflict');
    if (type === 'employee' && state.tasks.some((task) => task.assigneeId === id))
      throw new WorkspaceError('employeeConflict');
    const next = { ...state, [collection]: records.filter((record) => record.id !== id) };
    if (type === 'task') {
      next.activities = [
        taskActivity(prior, 'deleted', now, uuid),
        ...state.activities.filter((entry) => entry.taskId !== id),
      ].slice(0, maxActivities);
    }
    return next;
  }

  if (!prior && records.length >= maxRecords) throw new WorkspaceError('recordLimit');
  if (type === 'task' && !prior && state.nextTaskSequence >= Number.MAX_SAFE_INTEGER)
    throw new WorkspaceError('recordLimit');
  const values = parseForm(schema, { ...defaults, ...prior, ...input });
  validateRecord(state, type, values, prior);
  if (prior && Object.keys(values).every((field) => values[field] === prior[field])) return state;
  const updatedAt = prior && prior.updatedAt > now ? prior.updatedAt : now;
  const record = {
    ...values,
    id: prior?.id ?? uuid(),
    createdAt: prior?.createdAt ?? now,
    updatedAt,
  };
  let next = state;
  if (type === 'task') {
    record.number = prior?.number ?? state.nextTaskSequence;
    record.completedAt = values.status === 'completed' ? (prior?.completedAt ?? updatedAt) : null;
    const entries = changeKinds(values, prior).map((change) =>
      taskActivity(record, change, updatedAt, uuid),
    );
    next = {
      ...state,
      nextTaskSequence: state.nextTaskSequence + Number(!prior),
      activities: [...entries, ...state.activities].slice(0, maxActivities),
    };
  }
  return {
    ...next,
    [collection]: prior
      ? records.map((item) => (item.id === id ? record : item))
      : [...records, record],
  };
}
