import { maxRecords, workspaceSchema } from '../domain/schema.js';
import { defaultSettings, emptyWorkspace, WorkspaceError } from '../domain/workspace.js';

export const storageKey = 'taskflow-workspace:v1';
export const maxBackupBytes = 4 * 1024 * 1024;

export function parseBackup(raw) {
  if (new TextEncoder().encode(raw).length > maxBackupBytes) throw new WorkspaceError('tooLarge');
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new WorkspaceError('invalidJson');
  }
  if (!data || typeof data !== 'object' || !('schemaVersion' in data))
    throw new WorkspaceError('invalidBackup');
  if (data.schemaVersion === 0 && Array.isArray(data.tasks) && data.tasks.length <= maxRecords) {
    const numbers = [
      ...data.tasks.map((task) => task?.number),
      ...(Array.isArray(data.activities) ? data.activities.map((entry) => entry?.taskNumber) : []),
    ];
    if (numbers.some((number) => !Number.isSafeInteger(number) || number < 1)) {
      throw new WorkspaceError('invalidSequence');
    }
    data = {
      ...data,
      schemaVersion: 1,
      settings: data.settings ?? defaultSettings,
      nextTaskSequence:
        data.nextTaskSequence ?? 1 + numbers.reduce((max, number) => Math.max(max, number), 0),
    };
  }
  if (data.schemaVersion !== 1) throw new WorkspaceError('unsupportedVersion');
  const result = workspaceSchema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues.find(({ code }) => code === 'custom');
  const codes = [
    'duplicateId',
    'duplicateEmail',
    'unknownRelation',
    'invalidSequence',
    'dateOrder',
    'invalidTimestamp',
  ];
  throw new WorkspaceError(codes.includes(issue?.message) ? issue.message : 'invalidBackup');
}

export const exportBackup = (state) => JSON.stringify(state, null, 2);

export function serializeWorkspace(state) {
  const raw = JSON.stringify(state);
  if (new TextEncoder().encode(exportBackup(state)).length > maxBackupBytes)
    throw new WorkspaceError('tooLarge');
  return raw;
}

export function loadWorkspace(getStorage, seed) {
  let storage;
  let raw;
  try {
    storage = getStorage();
    raw = storage.getItem(storageKey);
  } catch {
    return { state: seed(), storage: null, raw: null, error: 'memoryMode' };
  }
  if (raw === null) return { state: seed(), storage, raw, error: null };
  try {
    return { state: parseBackup(raw), storage, raw, error: null };
  } catch (error) {
    return { state: emptyWorkspace(), storage, raw, error: error.code, locked: true };
  }
}

export function persistWorkspace(storage, state, expected) {
  if (!storage) return null;
  const raw = serializeWorkspace(state);
  try {
    if (storage.getItem(storageKey) !== expected) throw new WorkspaceError('otherTab');
    storage.setItem(storageKey, raw);
  } catch (error) {
    if (error instanceof WorkspaceError) throw error;
    throw new WorkspaceError(error.name === 'QuotaExceededError' ? 'storageFull' : 'storageError');
  }
  return raw;
}

export function taskCsv(tasks) {
  const cells = [
    'identifier',
    'title',
    'description',
    'status',
    'priority',
    'projectId',
    'assigneeId',
    'dueDate',
  ];
  const escape = (value) => {
    let text = String(value ?? '');
    // Include control-prefix characters that spreadsheet parsers can skip.
    // eslint-disable-next-line no-control-regex
    if (/^[\t\r\n]|^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const rows = tasks.map((task) =>
    cells
      .map((field) =>
        escape(field === 'identifier' ? 'TF-' + String(task.number).padStart(3, '0') : task[field]),
      )
      .join(','),
  );
  return '\uFEFF' + [cells.join(','), ...rows].join('\r\n') + '\r\n';
}

export function downloadFile(text, filename, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
