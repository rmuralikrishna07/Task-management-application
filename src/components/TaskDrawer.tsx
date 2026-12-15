import { useEffect, useState } from 'react';
import {
  Check,
  History,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Subtask,
  Task,
  TaskPriority,
  TaskStatus,
  UpdateTaskPayload,
} from '../types';
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META, STATUS_ORDER } from '../types';
import { formatTimestamp } from '../utils/date';

interface TaskDrawerProps {
  task: Task | null;
  existingCategories: string[];
  onClose: () => void;
  onUpdate: (id: string, patch: UpdateTaskPayload) => Promise<void>;
  onDelete: (task: Task) => Promise<void>;
}

export function TaskDrawer({
  task,
  existingCategories,
  onClose,
  onUpdate,
  onDelete,
}: TaskDrawerProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setCategory(task.category);
      setDueDate(task.dueDate || '');
      setNewSubtask('');
      setError(null);
    }
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [task, onClose]);

  if (!task) return null;

  const isDirty =
    title.trim() !== task.title ||
    description.trim() !== task.description ||
    (category.trim() || 'General') !== task.category ||
    (dueDate || null) !== task.dueDate;

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Task title cannot be empty.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onUpdate(task.id, {
        title: trimmedTitle,
        description: description.trim(),
        category: category.trim() || 'General',
        dueDate: dueDate || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSubtask = async (subtaskId: string) => {
    const nextSubtasks: Subtask[] = task.subtasks.map((s) =>
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );
    await onUpdate(task.id, { subtasks: nextSubtasks });
  };

  const handleAddSubtask = async () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    const nextSubtasks: Subtask[] = [
      ...task.subtasks,
      { id: crypto.randomUUID(), title: trimmed, completed: false },
    ];
    setNewSubtask('');
    await onUpdate(task.id, { subtasks: nextSubtasks });
  };

  const handleRemoveSubtask = async (subtaskId: string) => {
    const nextSubtasks = task.subtasks.filter((s) => s.id !== subtaskId);
    await onUpdate(task.id, { subtasks: nextSubtasks });
  };

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;

  return (
    <div className="drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-heading"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="drawer-header">
          <div className="drawer-header-meta">
            <span className={`badge ${STATUS_META[task.status].colorClass}`}>
              {STATUS_META[task.status].label}
            </span>
            <span className="drawer-timestamp">
              Updated {formatTimestamp(task.updatedAt)}
            </span>
          </div>
          <div className="drawer-header-actions">
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              onClick={() => onDelete(task)}
              aria-label="Delete task"
              title="Delete task"
            >
              <Trash2 size={17} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close details"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="drawer-body">
          {error && <div className="alert-error">{error}</div>}

          <div className="drawer-quick-controls">
            <div className="field">
              <label htmlFor="drawer-status">Status</label>
              <select
                id="drawer-status"
                className="input"
                value={task.status}
                onChange={(e) =>
                  onUpdate(task.id, { status: e.target.value as TaskStatus })
                }
              >
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="drawer-priority">Priority</label>
              <select
                id="drawer-priority"
                className="input"
                value={task.priority}
                onChange={(e) =>
                  onUpdate(task.id, { priority: e.target.value as TaskPriority })
                }
              >
                {PRIORITY_ORDER.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form onSubmit={handleSaveDetails} className="drawer-form">
            <div className="field">
              <label htmlFor="drawer-title" id="drawer-heading">
                Task Title
              </label>
              <input
                id="drawer-title"
                type="text"
                className="input input-lg"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="drawer-description">Notes & Description</label>
              <textarea
                id="drawer-description"
                className="textarea"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write task details, links, or blockers..."
              />
            </div>

            <div className="drawer-quick-controls">
              <div className="field">
                <label htmlFor="drawer-category">Tag / Project</label>
                <input
                  id="drawer-category"
                  type="text"
                  list="drawer-category-list"
                  className="input"
                  maxLength={40}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
                <datalist id="drawer-category-list">
                  {existingCategories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div className="field">
                <label htmlFor="drawer-due">Due Date</label>
                <div className="due-input-row">
                  <input
                    id="drawer-due"
                    type="date"
                    className="input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                  {dueDate && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setDueDate('')}
                      title="Clear due date"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isDirty && (
              <div className="save-banner">
                <span>You have unsaved detail changes</span>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={saving}
                >
                  <Save size={14} aria-hidden="true" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>

          <section className="drawer-section" aria-label="Checklist">
            <div className="drawer-section-header">
              <h3>Checklist</h3>
              {task.subtasks.length > 0 && (
                <span className="subtask-mini-pct">
                  {completedSubtasks}/{task.subtasks.length} done
                </span>
              )}
            </div>

            {task.subtasks.length > 0 && (
              <div className="progress-track progress-track-sm" style={{ marginBottom: '0.75rem' }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${(completedSubtasks / task.subtasks.length) * 100}%`,
                  }}
                />
              </div>
            )}

            <ul className="checklist-items">
              {task.subtasks.map((st) => (
                <li key={st.id} className="checklist-item">
                  <button
                    type="button"
                    className={`check-btn ${st.completed ? 'checked' : ''}`}
                    onClick={() => handleToggleSubtask(st.id)}
                    aria-label={`Toggle ${st.title}`}
                  >
                    {st.completed && <Check size={12} strokeWidth={3} />}
                  </button>
                  <span className={st.completed ? 'checklist-text-done' : 'checklist-text'}>
                    {st.title}
                  </span>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => handleRemoveSubtask(st.id)}
                    aria-label={`Delete ${st.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>

            <div className="subtask-add-row">
              <input
                type="text"
                className="input"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a checklist item..."
                aria-label="New checklist item"
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAddSubtask}
              >
                <Plus size={15} aria-hidden="true" />
                Add
              </button>
            </div>
          </section>

          <section className="drawer-section" aria-label="Activity log">
            <div className="drawer-section-header">
              <h3>
                <History size={15} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                Activity History
              </h3>
            </div>
            <ul className="activity-list">
              {task.activity.map((act) => (
                <li key={act.id} className="activity-item">
                  <span className="activity-dot" aria-hidden="true" />
                  <div className="activity-content">
                    <span className="activity-details">{act.details}</span>
                    <span className="activity-time">{formatTimestamp(act.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
