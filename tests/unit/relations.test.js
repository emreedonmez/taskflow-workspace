import { expect, it } from 'vitest';
import { applyCommand, emptyWorkspace } from '../../src/domain/workspace.js';
import {
  employeeTasks,
  filterTasks,
  isOverdue,
  localDate,
  projectTasks,
  summarize,
} from '../../src/domain/selectors.js';
import { isCalendarDate } from '../../src/domain/schema.js';

const make = (state, kind, input, id, now = '2026-12-09T00:00:00.000Z') =>
  applyCommand(state, { kind, input, id, now, uuid: () => crypto.randomUUID() });
const employee = { firstName: 'İpek', lastName: 'Kaya', email: '  IPEK@EXAMPLE.COM  ' };
function withRelations() {
  const one = make(emptyWorkspace(), 'employee.save', employee);
  return make(one, 'project.save', {
    name: 'Mobile',
    status: 'active',
    startDate: '2026-12-01',
    dueDate: '2026-12-11',
  });
}

it('normalizes email, rejects duplicates and validates real calendar dates', () => {
  const data = withRelations();
  expect(data.employees[0].email).toBe('ipek@example.com');
  expect(() => make(data, 'employee.save', employee)).toThrow('invalidForm');
  expect(() => make(data, 'employee.save', { ...employee, email: 'invalid' })).toThrow(
    'invalidForm',
  );
  expect(() => make(data, 'project.save', { name: 'Test', dueDate: '2026-02-30' })).toThrow(
    'invalidForm',
  );
  expect(() =>
    make(data, 'project.save', { name: 'Test', startDate: '2026-05-01', dueDate: '2026-04-01' }),
  ).toThrow('invalidForm');
  expect(isCalendarDate('2024-02-29')).toBe(true);
  expect(isCalendarDate('2023-02-29')).toBe(false);
  expect(isCalendarDate('0000-01-01')).toBe(false);
});

it('validates assignment availability and enforces deletion conflicts while retaining historical assignments', () => {
  let data = withRelations();
  const { id: projectId } = data.projects[0];
  const { id: assigneeId } = data.employees[0];
  const title = 'Test ilişkileri';
  expect(() => make(data, 'task.save', { title, assigneeId: crypto.randomUUID() })).toThrow(
    'invalidForm',
  );
  data = make(data, 'task.save', { title, projectId, assigneeId });
  const { id } = data.tasks[0];
  expect(() => make(data, 'project.delete', {}, projectId)).toThrow('projectConflict');
  expect(() => make(data, 'employee.delete', {}, assigneeId)).toThrow('employeeConflict');
  data = make(data, 'employee.save', { isActive: false }, assigneeId);
  data = make(data, 'project.save', { status: 'archived' }, projectId);
  expect(() => make(data, 'task.save', { title, assigneeId })).toThrow('invalidForm');
  expect(() => make(data, 'task.save', { title, projectId })).toThrow('invalidForm');
  data = make(data, 'task.save', { title: 'Düzenlendi', status: 'completed' }, id);
  expect(summarize(projectTasks(data.tasks, projectId))).toMatchObject({ total: 1, rate: 100 });
  expect(summarize(employeeTasks(data.tasks, assigneeId))).toMatchObject({
    total: 1,
    completed: 1,
  });
  data = make(data, 'task.save', { projectId: null, assigneeId: null }, id);
  expect(make(data, 'project.delete', {}, projectId).projects).toHaveLength(0);
  expect(make(data, 'employee.delete', {}, assigneeId).employees).toHaveLength(0);
  expect(() => make(data, 'task.delete', {}, crypto.randomUUID())).toThrow('missingRecord');
});

it('sorts deterministically, handles deadlines today and matches null relations', () => {
  const data = withRelations();
  const base = make(data, 'task.save', { title: 'Zeta', dueDate: '2026-12-09', priority: 'low' });
  const withTwo = make(
    base,
    'task.save',
    { title: 'Alfa', priority: 'urgent', projectId: data.projects[0].id },
    undefined,
    '2026-12-10T00:00:00.000Z',
  );
  const [first, second] = withTwo.tasks;
  const withEdit = make(
    withTwo,
    'task.save',
    { description: 'Özet İÇERİĞİ' },
    first.id,
    '2026-12-11T00:00:00.000Z',
  );
  expect(filterTasks(withEdit.tasks, { sort: 'updatedAt' }, 'tr')[0].number).toBe(first.number);
  expect(filterTasks(withEdit.tasks, { sort: 'dueDate' }, 'tr')[0].number).toBe(first.number);
  expect(filterTasks(withEdit.tasks, { sort: 'title' }, 'tr')[0].number).toBe(second.number);
  expect(filterTasks(withEdit.tasks, { sort: 'priority' }, 'tr')[0].number).toBe(second.number);
  expect(
    filterTasks(withEdit.tasks, { q: 'içeriği', projectId: 'none', assigneeId: 'none' }, 'tr'),
  ).toHaveLength(1);
  expect(filterTasks(withEdit.tasks, { status: 'completed' }, 'tr')).toHaveLength(0);
  expect(isOverdue(first, '2026-12-09')).toBe(false);
  expect(isOverdue(first, '2026-12-10')).toBe(true);
  expect(localDate(new Date(2026, 0, 2))).toBe('2026-01-02');
  expect(summarize([])).toEqual({
    total: 0,
    pending: 0,
    in_progress: 0,
    completed: 0,
    overdue: 0,
    rate: 0,
  });
});
