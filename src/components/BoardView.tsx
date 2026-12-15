import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Task, TaskStatus } from '../types';
import { STATUS_META, STATUS_ORDER } from '../types';
import { TaskCard } from './TaskCard';

interface BoardViewProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onQuickAddInColumn: (status: TaskStatus) => void;
}

export function BoardView({
  tasks,
  onSelectTask,
  onStatusChange,
  onQuickAddInColumn,
}: BoardViewProps) {
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggingId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingId;
    setDragOverStatus(null);
    setDraggingId(null);
    if (!taskId) return;

    const existing = tasks.find((t) => t.id === taskId);
    if (existing && existing.status !== targetStatus) {
      onStatusChange(taskId, targetStatus);
    }
  };

  return (
    <div className="board-grid" role="region" aria-label="Kanban task board">
      {STATUS_ORDER.map((status) => {
        const meta = STATUS_META[status];
        const columnTasks = tasks.filter((t) => t.status === status);
        const isDropTarget = dragOverStatus === status;

        return (
          <section
            key={status}
            className={`board-column ${isDropTarget ? 'board-column-dragover' : ''}`}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={() => {
              if (dragOverStatus === status) setDragOverStatus(null);
            }}
            onDrop={(e) => handleDrop(e, status)}
            aria-label={`${meta.label} column`}
          >
            <header className="board-column-header">
              <div className="board-column-title-wrap">
                <span className={`status-dot ${meta.colorClass}`} aria-hidden="true" />
                <h2 className="board-column-title">{meta.label}</h2>
                <span className="column-count">{columnTasks.length}</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => onQuickAddInColumn(status)}
                aria-label={`Add task to ${meta.label}`}
                title={`Add task to ${meta.label}`}
              >
                <Plus size={16} />
              </button>
            </header>

            <div className="board-column-body">
              {columnTasks.length === 0 ? (
                <div className="column-empty">
                  <p>No tasks in {meta.label}</p>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onQuickAddInColumn(status)}
                  >
                    <Plus size={14} aria-hidden="true" />
                    Add task
                  </button>
                </div>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    draggable
                    onSelect={onSelectTask}
                    onStatusChange={onStatusChange}
                    onDragStart={handleDragStart}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
