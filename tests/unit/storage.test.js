import { expect, it } from 'vitest';
import { demoWorkspace } from '../../src/data/demo.js';
import { applyCommand, emptyWorkspace } from '../../src/domain/workspace.js';
import {
  exportBackup,
  loadWorkspace,
  maxBackupBytes,
  parseBackup,
  persistWorkspace,
  storageKey,
  taskCsv,
} from '../../src/storage/workspaceStorage.js';

const day = new Date('2026-12-09T11:00:00Z');
const seed = () => demoWorkspace(undefined, day);
function local(raw = null) {
  const records = new Map(raw === null ? [] : [[storageKey, raw]]);
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  };
}

it('validates the deterministic 32-task example and preserves IDs, dates and sequence', () => {
  const demo = seed();
  expect(demo).toEqual(seed());
  expect(demo.tasks).toHaveLength(32);
  expect(demo.employees).toHaveLength(6);
  expect(demo.projects).toHaveLength(4);
  expect(parseBackup(exportBackup(demo))).toEqual(demo);
  const revised = applyCommand(demo, {
    kind: 'task.save',
    input: { title: 'Next' },
    now: day.toISOString(),
    uuid: () => crypto.randomUUID(),
  });
  const storage = local();
  persistWorkspace(storage, revised, null);
  expect(loadWorkspace(() => storage, seed).state.nextTaskSequence).toBe(34);
});

it('seeds a new key once and respects an explicitly empty workspace', () => {
  const storage = local();
  const initial = loadWorkspace(() => storage, seed);
  expect(initial.state.tasks).toHaveLength(32);
  const first = persistWorkspace(storage, initial.state, null);
  const state = emptyWorkspace();
  const raw = persistWorkspace(storage, state, first);
  expect(
    loadWorkspace(
      () => storage,
      () => {
        throw Error('unexpected seed');
      },
    ),
  ).toMatchObject({ state, raw });
});

it('loads in memory mode when storage is unavailable and keeps damaged storage locked', () => {
  expect(
    loadWorkspace(() => {
      throw Error('blocked');
    }, seed).error,
  ).toBe('memoryMode');
  const storage = local('{oops');
  expect(loadWorkspace(() => storage, seed)).toMatchObject({
    locked: true,
    error: 'invalidJson',
    raw: '{oops',
  });
  expect(storage.getItem(storageKey)).toBe('{oops');
});

it('rejects quota failure, inaccessible writes and a changed tab without replacing the previous bytes', () => {
  const good = local('{}');
  expect(() => persistWorkspace(good, emptyWorkspace(), null)).toThrow('otherTab');
  expect(good.getItem(storageKey)).toBe('{}');
  const makeFail = (name) => ({
    ...good,
    setItem: () => {
      throw new DOMException('Browser error', name);
    },
  });
  expect(() => persistWorkspace(makeFail('QuotaExceededError'), emptyWorkspace(), '{}')).toThrow(
    'storageFull',
  );
  expect(() => persistWorkspace(makeFail('SecurityError'), emptyWorkspace(), '{}')).toThrow(
    'storageError',
  );
});

it('migrates v0 deliberately and rejects new versions and malformed structures', () => {
  const original = seed();
  const old = { ...original, schemaVersion: 0, nextTaskSequence: undefined, settings: undefined };
  expect(parseBackup(JSON.stringify(old))).toEqual(original);
  expect(() => parseBackup('null')).toThrow('invalidBackup');
  expect(() => parseBackup('{"schemaVersion":77}')).toThrow('unsupportedVersion');
  expect(() => parseBackup('{"schemaVersion":1}')).toThrow('invalidBackup');
  expect(() => parseBackup(' '.repeat(maxBackupBytes + 1))).toThrow('tooLarge');
});

it('rejects duplicate IDs, emails, invalid links, or non-monotonic sequences', () => {
  const original = seed();
  const attempt = (mutate, error) => {
    const backup = structuredClone(original);
    mutate(backup);
    expect(() => parseBackup(exportBackup(backup))).toThrow(error);
  };
  attempt((backup) => backup.tasks.push(backup.tasks[0]), 'duplicateId');
  attempt((backup) => {
    backup.employees[1].email = backup.employees[0].email.toUpperCase();
  }, 'duplicateEmail');
  attempt((backup) => {
    backup.tasks[0].projectId = crypto.randomUUID();
  }, 'unknownRelation');
  attempt((backup) => {
    backup.activities[0].taskNumber = 500;
  }, 'unknownRelation');
  attempt((backup) => {
    backup.nextTaskSequence = 32;
  }, 'invalidSequence');
  attempt((backup) => {
    backup.tasks[0].completedAt = null;
  }, 'invalidTimestamp');
  attempt((backup) => {
    backup.projects[0].dueDate = '2001-01-01';
  }, 'dateOrder');
});

it('escapes CSV delimiters and neutralizes formula-like values without changing source data', () => {
  const task = { ...seed().tasks[0], title: '  =SUM(1,2)', description: 'a,"quoted"\nmultiline' };
  const csv = taskCsv([task]);
  expect(csv).toContain('"\'  =SUM(1,2)"');
  expect(csv).toContain('"a,""quoted""\nmultiline"');
  expect(csv).toContain('"TF-001"');
  expect(task.title).toBe('  =SUM(1,2)');
});
