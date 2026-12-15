import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { CreateTaskPayload, TaskPriority, TaskStatus } from '../types';
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META, STATUS_ORDER } from '../types';

interface QuickCreateModalProps {
  isOpen: boolean;
  initialStatus: TaskStatus;
  existingCategories: string[];
  onClose: () => void;
  onCreate: (payload: CreateTaskPayload) => Promise<void>;
}

const DEFAULT_CATEGORIES = ['General', 'Engineering', 'Product', 'Design', 'Operations'];

export function QuickCreateModal({
  isOpen,
  initialStatus,
  existingCategories,
  onClose,
  onCreate,
}: QuickCreateModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState('General');
  const [dueDate, setDueDate] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState<Array<{ id: string; title: string; completed: boolean }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setStatus(initialStatus);
      setError(null);
      setTimeout(() => titleRef.current?.focus(), 20);
    }
  }, [isOpen, initialStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const suggestedCategories = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories])
  );

  const handleAddSubtask = () => {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: crypto.randomUUID(), title: trimmed, completed: false },
    ]);
    setSubtaskDraft('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a task title.');
      titleRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        title: trimmedTitle,
        description: description.trim(),
        status,
        priority,
        category: category.trim() || 'General',
        dueDate: dueDate || null,
        subtasks,
      });
      setTitle('');
      setDescription('');
      setPriority('medium');
      setCategory('General');
      setDueDate('');
      setSubtasks([]);
      setSubtaskDraft('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <h2 id="create-task-title">Create New Task</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="alert-error">{error}</div>}

          <div className="field">
            <label htmlFor="new-task-title">Title *</label>
            <input
              ref={titleRef}
              id="new-task-title"
              type="text"
              className="input"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship sprint retrospective summary"
            />
          </div>

          <div className="field">
            <label htmlFor="new-task-desc">Notes & Description</label>
            <textarea
              id="new-task-desc"
              className="textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, links, or acceptance criteria..."
            />
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="new-task-status">Status</label>
              <select
                id="new-task-status"
                className="input"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="new-task-priority">Priority</label>
              <select
                id="new-task-priority"
                className="input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                {PRIORITY_ORDER.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="new-task-category">Tag / Project</label>
              <input
                id="new-task-category"
                type="text"
                list="category-suggestions"
                className="input"
                maxLength={40}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="General"
              />
              <datalist id="category-suggestions">
                {suggestedCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="field">
              <label htmlFor="new-task-due">Due Date</label>
              <input
                id="new-task-due"
                type="date"
                className="input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="new-subtask-input">Checklist Items</label>
            <div className="subtask-add-row">
              <input
                id="new-subtask-input"
                type="text"
                className="input"
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a checklist step and press Enter..."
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
            {subtasks.length > 0 && (
              <ul className="subtask-draft-list">
                {subtasks.map((st) => (
                  <li key={st.id} className="subtask-draft-item">
                    <span>{st.title}</span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() =>
                        setSubtasks((prev) => prev.filter((item) => item.id !== st.id))
                      }
                      aria-label={`Remove ${st.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <footer className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Task'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
