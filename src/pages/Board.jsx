import { useState } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { GripVertical, Plus } from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { useOverlay } from '../context/Overlay.jsx';
import { statuses } from '../domain/schema.js';
import { displayId, filterTasks } from '../domain/selectors.js';
import {
  Avatar,
  Badge,
  ErrorMessage,
  IconButton,
  PageHeading,
  ProjectLabel,
  Select,
} from '../components/ui.jsx';
import { TaskFilters, TaskViewLinks, useTaskFilters } from './Tasks.jsx';

function keyboardColumn(event, { currentCoordinates, context }) {
  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.code];
  if (!direction) return undefined;
  event.preventDefault();
  const { active, over, droppableRects, collisionRect } = context;
  const current = statuses.indexOf(over?.id ?? active?.data.current?.status);
  const target = droppableRects.get(statuses[current + direction]);
  if (!target || !collisionRect) return undefined;
  return {
    x:
      currentCoordinates.x +
      target.left +
      target.width / 2 -
      (collisionRect.left + collisionRect.width / 2),
    y: currentCoordinates.y,
  };
}

function detectCollision(args) {
  if (!args.pointerCoordinates) return closestCenter(args);
  return pointerWithin(args);
}

function BoardCard({ task, onMove }) {
  const { data, locked, t } = useWorkspace();
  const open = useOverlay();
  const taskId = displayId(task.number);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } =
    useDraggable({ id: task.id, data: { status: task.status }, disabled: locked });
  const style = transform
    ? { transform: 'translate3d(' + transform.x + 'px,' + transform.y + 'px,0)' }
    : undefined;
  return (
    <article
      ref={setNodeRef}
      style={style}
      className={'board-card' + (isDragging ? ' dragging' : '')}
    >
      <div className="board-card-top">
        <span className="mono muted">{taskId}</span>
        <IconButton
          ref={setActivatorNodeRef}
          icon={GripVertical}
          className="drag-button"
          {...attributes}
          {...listeners}
          label={t('drag', { task: taskId })}
          disabled={locked}
        />
      </div>
      <button
        type="button"
        className="board-task-title"
        onClick={() => open({ type: 'task', id: task.id, mode: 'view' })}
      >
        {task.title}
      </button>
      {!data.teamMode && (
        <ProjectLabel project={data.projects.find((project) => project.id === task.projectId)} />
      )}
      <div className="board-card-meta">
        <Badge priority value={task.priority} />
        {task.assigneeId && (
          <Avatar person={data.employees.find((person) => person.id === task.assigneeId)} />
        )}
      </div>
      <Select
        value={task.status}
        aria-label={t('moveTask', { task: taskId })}
        disabled={locked}
        onChange={(event) => onMove(task.id, event.target.value)}
      >
        {statuses.map((status) => (
          <option key={status} value={status}>
            {t(status)}
          </option>
        ))}
      </Select>
    </article>
  );
}

function BoardColumn({ status, tasks, visible, onMove }) {
  const { t, locked } = useWorkspace();
  const open = useOverlay();
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      data-status={status}
      aria-label={t(status)}
      className={'board-column' + (visible ? ' is-visible' : '') + (isOver ? ' is-over' : '')}
    >
      <div className="board-column-head">
        <h2>
          <Badge value={status} />
          <span className="mono muted">{tasks.length}</span>
        </h2>
        <IconButton
          icon={Plus}
          label={t('addInColumn', { status: t(status) })}
          disabled={locked}
          onClick={() => open({ type: 'task', preset: { status } })}
        />
      </div>
      <div className="board-cards">
        {tasks.length ? (
          tasks.map((task) => <BoardCard key={task.id} task={task} onMove={onMove} />)
        ) : (
          <p className="board-empty muted">{t('noResults')}</p>
        )}
      </div>
    </section>
  );
}

export default function Board({ heading, summary, actions } = {}) {
  const { data, t, language, today, command } = useWorkspace();
  const control = useTaskFilters();
  const [visible, setVisible] = useState(statuses[0]);
  const [error, setError] = useState(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardColumn }),
  );
  const statusFilter = statuses.includes(control.filters.status) ? control.filters.status : '';
  const matches = filterTasks(data.tasks, { ...control.filters, status: '' }, language, today);

  function move(id, status) {
    try {
      command('task.save', { status }, id);
      setError(null);
    } catch (problem) {
      setError(problem.code);
    }
  }

  return (
    <>
      <PageHeading
        title={heading ?? t('board')}
        description={summary ?? t('boardIntro')}
        actions={actions ?? <TaskViewLinks query={control.query} active="boardView" />}
      />
      <section className="panel board-filters" aria-label={t('filters')}>
        <TaskFilters control={control} board />
        {statusFilter && (
          <div className="board-scope">
            <Badge value={statusFilter} />
            <button
              type="button"
              className="button subtle"
              onClick={() => control.setFilter('status', '')}
            >
              {t('clear')}
            </button>
          </div>
        )}
      </section>
      <div className="mobile-column-select">
        <label htmlFor="mobile-board-column">{t('boardColumn')}</label>
        <Select
          id="mobile-board-column"
          value={visible}
          onChange={(event) => setVisible(event.target.value)}
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              {t(status)}
            </option>
          ))}
        </Select>
      </div>
      <ErrorMessage>{error && t(error)}</ErrorMessage>
      <DndContext
        sensors={sensors}
        collisionDetection={detectCollision}
        accessibility={{
          screenReaderInstructions: { draggable: t('dragInstructions') },
          announcements: {
            onDragStart: () => t('dragStart'),
            onDragOver: ({ over }) => (over ? t('dragOver', { status: t(over.id) }) : undefined),
            onDragEnd: () => t('dragEnd'),
            onDragCancel: () => t('dragCancel'),
          },
        }}
        onDragEnd={({ active, over }) => {
          if (over && active.data.current.status !== over.id) move(active.id, over.id);
        }}
      >
        <div className="board-grid">
          {statuses.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              visible={status === visible}
              onMove={move}
              tasks={matches.filter(
                (task) => status === task.status && (!statusFilter || statusFilter === status),
              )}
            />
          ))}
        </div>
      </DndContext>
    </>
  );
}
