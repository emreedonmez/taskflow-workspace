import { z } from 'zod';

export const statuses = ['pending', 'in_progress', 'completed'];
export const priorities = ['low', 'medium', 'high', 'urgent'];
export const projectStatuses = ['planned', 'active', 'completed', 'archived'];
export const projectColors = ['forest', 'amber', 'blue', 'rose', 'stone'];
export const themes = ['system', 'light', 'dark'];
export const languages = ['tr', 'en'];
export const maxRecords = 1000;
export const maxActivities = 150;
export const limits = {
  title: 120,
  description: 1500,
  name: 70,
  person: 50,
  department: 70,
  jobTitle: 80,
  email: 160,
};

export function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(+date) && date.toISOString().slice(0, 10) === value;
}

const uuid = z.uuid();
const date = z.string().refine(isCalendarDate, { message: 'invalidDate' }).nullable();
const timestamp = z.iso
  .datetime({ precision: 3 })
  .refine(
    (value) => isCalendarDate(value.slice(0, 10)) && new Date(value).toISOString() === value,
    { message: 'invalidTimestamp' },
  );
const required = (max) =>
  z.string().trim().min(1, { message: 'required' }).max(max, { message: 'tooLong' });
const optional = (max) => z.string().trim().max(max, { message: 'tooLong' });
const metadata = { id: uuid, createdAt: timestamp, updatedAt: timestamp };
const sequence = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
export const settingsSchema = z.object({ language: z.enum(languages), theme: z.enum(themes) });
export const taskInput = z.object({
  title: required(limits.title),
  description: optional(limits.description),
  status: z.enum(statuses),
  priority: z.enum(priorities),
  projectId: uuid.nullable(),
  assigneeId: uuid.nullable(),
  dueDate: date,
});
export const projectInput = z.object({
  name: required(limits.name),
  description: optional(limits.description),
  status: z.enum(projectStatuses),
  color: z.enum(projectColors).nullable(),
  startDate: date,
  dueDate: date,
});
export const employeeInput = z.object({
  firstName: required(limits.person),
  lastName: required(limits.person),
  email: required(limits.email)
    .toLowerCase()
    .pipe(z.email({ message: 'invalidEmail' })),
  department: optional(limits.department),
  jobTitle: optional(limits.jobTitle),
  isActive: z.boolean(),
});

const activitySchema = z.object({
  id: uuid,
  taskId: uuid.nullable(),
  taskNumber: sequence,
  title: required(limits.title),
  kind: z.enum(['created', 'edited', 'status', 'priority', 'assignment', 'project', 'deleted']),
  createdAt: timestamp,
});

export const workspaceSchema = z
  .object({
    schemaVersion: z.literal(1),
    tasks: z
      .array(
        taskInput.extend({
          ...metadata,
          number: sequence,
          completedAt: timestamp.nullable(),
        }),
      )
      .max(maxRecords),
    projects: z.array(projectInput.extend(metadata)).max(maxRecords),
    employees: z.array(employeeInput.extend(metadata)).max(maxRecords),
    activities: z.array(activitySchema).max(maxActivities),
    settings: settingsSchema,
    nextTaskSequence: sequence,
  })
  .superRefine((state, ctx) => {
    const fail = (message) => ctx.addIssue({ code: 'custom', message });
    const records = [...state.tasks, ...state.projects, ...state.employees];
    const ids = [...records, ...state.activities].map((record) => record.id);
    const tasks = new Map(state.tasks.map((task) => [task.id, task]));
    const numbers = new Set(state.tasks.map((task) => task.number));
    const projects = new Set(state.projects.map((project) => project.id));
    const employees = new Set(state.employees.map((employee) => employee.id));
    const emails = new Set(state.employees.map((employee) => employee.email));
    if (new Set(ids).size !== ids.length || numbers.size !== state.tasks.length)
      fail('duplicateId');
    if (emails.size !== state.employees.length) fail('duplicateEmail');
    if (records.some((record) => record.updatedAt < record.createdAt)) fail('invalidTimestamp');
    if (
      state.tasks.some(
        (task) =>
          (task.assigneeId && !employees.has(task.assigneeId)) ||
          (task.projectId && !projects.has(task.projectId)),
      )
    )
      fail('unknownRelation');
    if (
      state.tasks.some(
        (task) =>
          (task.status === 'completed') !== Boolean(task.completedAt) ||
          (task.completedAt &&
            (task.completedAt < task.createdAt || task.completedAt > task.updatedAt)),
      )
    )
      fail('invalidTimestamp');
    if (
      state.projects.some(
        (project) => project.startDate && project.dueDate && project.dueDate < project.startDate,
      )
    )
      fail('dateOrder');
    if (
      state.activities.some((entry) =>
        entry.kind === 'deleted'
          ? entry.taskId !== null || numbers.has(entry.taskNumber)
          : tasks.get(entry.taskId)?.number !== entry.taskNumber,
      )
    )
      fail('unknownRelation');
    if (
      [...numbers, ...state.activities.map((entry) => entry.taskNumber)].some(
        (number) => number >= state.nextTaskSequence,
      )
    )
      fail('invalidSequence');
  });
