import { Calendar, Check, CheckSquare, GripVertical } from 'lucide-react';
import type { Task, TaskStatus } from '../types';
import { PRIORITY_META, STATUS_META, STATUS_ORDER } from '../types';
import { formatDueDate, getDueUrgency } from '../utils/date';

interface TaskCardProps {
  task: Task;
  draggable?: boolean;
  onSelect: (task: Task) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onDragStart?: (e: React.DragEvent, taskId: string) => void;
}

export function TaskCard({
  task,
  draggable = false,
  onSelect,
  onStatusChange,
  onDragStart,
}: TaskCardProps) {
  const priorityInfo = PRIORITY_META[task.priority];
  const urgency = getDueUrgency(task.dueDate, task.status);
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const totalSubtasks = task.subtasks.length;
  const isDone = task.status === 'done';

  const handleToggleDone = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStatusChange(task.id, isDone ? 'todo' : 'done');
  };

  return (
    <article
      className={`task-card ${isDone ? 'task-card-done' : ''}`}
      draggable={draggable}
      onDragStart={(e) => onDragStart?.(e, task.id)}
      onClick={() => onSelect(task)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(task);
        }
      }}
      aria-label={`Task: ${task.title}`}
    >
      <div className="task-card-top">
        <div className="task-badges">
          <span className={`badge ${priorityInfo.colorClass}`}>
            {priorityInfo.label}
          </span>
          <span className="badge badge-category">{task.category}</span>
        </div>

        <div className="task-card-controls" onClick={(e) => e.stopPropagation()}>
          {draggable && (
            <span className="drag-handle" aria-hidden="true" title="Drag to move">
              <GripVertical size={14} />
            </span>
          )}
          <button
            type="button"
            className={`check-btn ${isDone ? 'checked' : ''}`}
            onClick={handleToggleDone}
            aria-label={isDone ? 'Mark as To Do' : 'Mark as Done'}
            title={isDone ? 'Reopen task' : 'Complete task'}
          >
            {isDone && <Check size={12} strokeWidth={3} />}
          </button>
        </div>
      </div>

      <h3 className={`task-title ${isDone ? 'task-title-done' : ''}`}>
        {task.title}
      </h3>

      {task.description && (
        <p className="task-excerpt">{task.description}</p>
      )}

      {totalSubtasks > 0 && (
        <div className="subtask-mini">
          <div className="subtask-mini-row">
            <span className="subtask-mini-label">
              <CheckSquare size={12} aria-hidden="true" />
              {completedSubtasks}/{totalSubtasks}
            </span>
            <span className="subtask-mini-pct">
              {Math.round((completedSubtasks / totalSubtasks) * 100)}%
            </span>
          </div>
          <div className="progress-track progress-track-sm">
            <div
              className="progress-fill"
              style={{
                width: `${(completedSubtasks / totalSubtasks) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      <div className="task-card-footer">
        {task.dueDate ? (
          <span className={`due-pill due-${urgency}`}>
            <Calendar size={12} aria-hidden="true" />
            {urgency === 'overdue' ? `Overdue · ${formatDueDate(task.dueDate)}` : formatDueDate(task.dueDate)}
          </span>
        ) : (
          <span className="due-pill due-none">No due date</span>
        )}

        <select
          className="inline-status-select"
          value={task.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
          aria-label={`Change status for ${task.title}`}
        >
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].shortLabel}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}
