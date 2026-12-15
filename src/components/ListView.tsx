import { Calendar, Check, CheckSquare, Trash2 } from 'lucide-react';
import type { Task, TaskPriority, TaskStatus } from '../types';
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META, STATUS_ORDER } from '../types';
import { formatDueDate, getDueUrgency } from '../utils/date';

interface ListViewProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onUpdateTask: (id: string, patch: { status?: TaskStatus; priority?: TaskPriority }) => void;
  onDeleteTask: (task: Task) => void;
}

export function ListView({
  tasks,
  onSelectTask,
  onUpdateTask,
  onDeleteTask,
}: ListViewProps) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">No matching tasks</p>
        <p className="empty-state-sub">
          Try clearing filters or create a new task to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="list-table-wrap">
      <table className="task-table">
        <thead>
          <tr>
            <th style={{ width: '40px' }}>Done</th>
            <th>Task</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Tag</th>
            <th>Due Date</th>
            <th>Checklist</th>
            <th style={{ width: '44px' }} aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const isDone = task.status === 'done';
            const urgency = getDueUrgency(task.dueDate, task.status);
            const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

            return (
              <tr
                key={task.id}
                className={`task-row ${isDone ? 'task-row-done' : ''}`}
                onClick={() => onSelectTask(task)}
              >
                <td onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className={`check-btn ${isDone ? 'checked' : ''}`}
                    onClick={() =>
                      onUpdateTask(task.id, { status: isDone ? 'todo' : 'done' })
                    }
                    aria-label={isDone ? 'Mark as To Do' : 'Mark as Done'}
                  >
                    {isDone && <Check size={12} strokeWidth={3} />}
                  </button>
                </td>
                <td>
                  <div className="list-title-cell">
                    <span className={`list-task-title ${isDone ? 'task-title-done' : ''}`}>
                      {task.title}
                    </span>
                    {task.description && (
                      <span className="list-task-desc">{task.description}</span>
                    )}
                  </div>
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  <select
                    className={`table-select ${STATUS_META[task.status].colorClass}`}
                    value={task.status}
                    onChange={(e) =>
                      onUpdateTask(task.id, { status: e.target.value as TaskStatus })
                    }
                    aria-label={`Status for ${task.title}`}
                  >
                    {STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  <select
                    className={`table-select ${PRIORITY_META[task.priority].colorClass}`}
                    value={task.priority}
                    onChange={(e) =>
                      onUpdateTask(task.id, { priority: e.target.value as TaskPriority })
                    }
                    aria-label={`Priority for ${task.title}`}
                  >
                    {PRIORITY_ORDER.map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_META[p].label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <span className="badge badge-category">{task.category}</span>
                </td>
                <td>
                  {task.dueDate ? (
                    <span className={`due-pill due-${urgency}`}>
                      <Calendar size={12} aria-hidden="true" />
                      {formatDueDate(task.dueDate)}
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td>
                  {task.subtasks.length > 0 ? (
                    <span className="subtask-mini-label">
                      <CheckSquare size={13} aria-hidden="true" />
                      {doneSubtasks}/{task.subtasks.length}
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => onDeleteTask(task)}
                    aria-label={`Delete ${task.title}`}
                    title="Delete task"
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
