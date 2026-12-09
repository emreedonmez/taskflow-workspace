import { describe, expect, it } from 'vitest';
import { applyCommand, emptyWorkspace } from '../../src/domain/workspace.js';
import { filterTasks, summarize } from '../../src/domain/selectors.js';

const now = '2026-12-09T11:00:00.000Z';
const later = '2026-12-10T11:00:00.000Z';
const run = (state, kind, input = {}, id, stamp = now) =>
  applyCommand(state, { kind, input, id, now: stamp, uuid: () => crypto.randomUUID() });

describe('workspace commands', () => {
  it('creates trimmed, linked-optional tasks with stable display identifiers', () => {
    const state = run(emptyWorkspace(), 'task.save', { title: '  İnceleme  ' });
    expect(state.tasks[0]).toMatchObject({
      title: 'İnceleme',
      number: 1,
      status: 'pending',
      priority: 'medium',
    });
    const removed = run(state, 'task.delete', {}, state.tasks[0].id);
    expect(removed.activities.map((a) => a.kind)).toEqual(['deleted']);
    expect(run(removed, 'task.save', { title: 'Next' }).tasks[0].number).toBe(2);
  });
  it('sets, keeps and clears the completion timestamp', () => {
    const created = run(emptyWorkspace(), 'task.save', { title: 'Task', status: 'completed' });
    const { id } = created.tasks[0];
    const edited = run(created, 'task.save', { title: 'Task updated' }, id, later);
    expect(edited.tasks[0].completedAt).toBe(now);
    const reopened = run(edited, 'task.save', { status: 'in_progress' }, id, later);
    expect(reopened.tasks[0].completedAt).toBeNull();
    expect(
      run(reopened, 'task.save', { status: 'completed' }, id, later).tasks[0].completedAt,
    ).toBe(later);
  });
  it('combines Turkish search, priorities and local overdue dates', () => {
    const item = {
      id: 'a',
      number: 1,
      title: 'IŞIK İyileştirmesi',
      description: '',
      status: 'pending',
      priority: 'urgent',
      dueDate: '2026-12-08',
    };
    expect(
      filterTasks([item], { q: 'ışık', priority: 'urgent', overdue: 'yes' }, 'tr', '2026-12-09'),
    ).toEqual([item]);
    expect(
      summarize([item, { ...item, status: 'completed' }, { ...item, dueDate: null }], '2026-12-09'),
    ).toMatchObject({ total: 3, completed: 1, overdue: 1, rate: 33 });
  });
});
