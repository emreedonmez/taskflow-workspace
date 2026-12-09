import { priorities } from './schema.js';

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('-');
}

export function isOverdue(task, today = localDate()) {
  return task.status !== 'completed' && task.dueDate !== null && task.dueDate < today;
}

export function summarize(tasks, today = localDate()) {
  const counts = {
    total: tasks.length,
    pending: 0,
    in_progress: 0,
    completed: 0,
    overdue: 0,
    rate: 0,
  };
  for (const task of tasks) {
    counts[task.status] += 1;
    counts.overdue += Number(isOverdue(task, today));
  }
  if (counts.total) counts.rate = Math.round((counts.completed / counts.total) * 100);
  return counts;
}

export const projectTasks = (tasks, projectId) =>
  tasks.filter((task) => task.projectId === projectId);
export const employeeTasks = (tasks, employeeId) =>
  tasks.filter((task) => task.assigneeId === employeeId);
export const displayId = (number) => 'TF-' + String(number).padStart(3, '0');
export const fullName = ({ firstName, lastName }) => firstName + ' ' + lastName;
const compare = (left, right) => (left < right ? -1 : Number(left > right));

export function searchText(value, language) {
  return value.normalize('NFC').toLocaleLowerCase(language === 'tr' ? 'tr-TR' : 'en-US');
}

export function filterTasks(tasks, filters, language, today = localDate()) {
  const query = searchText((filters.q ?? '').trim(), language);
  const matches = tasks.filter((task) => {
    if (
      query &&
      ![task.title, task.description, displayId(task.number)].some((text) =>
        searchText(text, language).includes(query),
      )
    )
      return false;
    for (const field of ['status', 'priority', 'projectId', 'assigneeId']) {
      const filter = filters[field];
      if (filter && (filter === 'none' ? task[field] !== null : task[field] !== filter))
        return false;
    }
    return filters.overdue !== 'yes' || isOverdue(task, today);
  });
  const collator = new Intl.Collator(language, { sensitivity: 'base', numeric: true });
  return matches.sort((left, right) => {
    let order;
    switch (filters.sort) {
      case 'dueDate':
        order = compare(left.dueDate ?? '9999-99-99', right.dueDate ?? '9999-99-99');
        break;
      case 'updatedAt':
        order = compare(right.updatedAt, left.updatedAt);
        break;
      case 'title':
        order = collator.compare(left.title, right.title);
        break;
      case 'priority':
        order = priorities.indexOf(right.priority) - priorities.indexOf(left.priority);
        break;
      default:
        order = compare(right.createdAt, left.createdAt);
    }
    return order || right.number - left.number;
  });
}
