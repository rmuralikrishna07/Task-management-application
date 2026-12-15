import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import * as api from './api';
import { BoardView } from './components/BoardView';
import { ListView } from './components/ListView';
import { QuickCreateModal } from './components/QuickCreateModal';
import { StatsStrip } from './components/StatsStrip';
import { TaskDrawer } from './components/TaskDrawer';
import { TimelineView } from './components/TimelineView';
import { Toast, type ToastMessage } from './components/Toast';
import { Toolbar } from './components/Toolbar';
import type {
  CreateTaskPayload,
  FilterState,
  Task,
  TaskStats,
  TaskStatus,
  UpdateTaskPayload,
  ViewMode,
} from './types';

const INITIAL_FILTERS: FilterState = {
  q: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  overdueOnly: false,
  sort: 'position',
};

const EMPTY_STATS: TaskStats = {
  total: 0,
  completed: 0,
  active: 0,
  overdue: 0,
  dueToday: 0,
  completionRate: 0,
  byStatus: { todo: 0, in_progress: 0, review: 0, done: 0 },
  byPriority: { low: 0, medium: 0, high: 0, urgent: 0 },
  categories: [],
};

function getInitialViewMode(): ViewMode {
  const saved = localStorage.getItem('taskflow_view');
  if (saved === 'board' || saved === 'list' || saved === 'timeline') return saved;
  return 'board';
}

export function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<TaskStats>(EMPTY_STATS);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createInitialStatus, setCreateInitialStatus] = useState<TaskStatus>('todo');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: Omit<ToastMessage, 'id'>) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = crypto.randomUUID();
    setToast({ id, ...msg });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 5000);
  }, []);

  useEffect(() => {
    localStorage.setItem('taskflow_view', viewMode);
  }, [viewMode]);

  const loadData = useCallback(async (activeFilters: FilterState) => {
    try {
      const [fetchedTasks, fetchedStats] = await Promise.all([
        api.fetchTasks(activeFilters),
        api.fetchStats(),
      ]);
      setTasks(fetchedTasks);
      setStats(fetchedStats);
      setErrorBanner(null);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to reach TaskFlow server'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);

  // Global keyboard shortcuts: '/' for search, 'n' for New Task
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isTyping || createOpen || selectedTaskId) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setCreateInitialStatus('todo');
        setCreateOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, selectedTaskId]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const handleFilterChange = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleQuickStatFilter = (preset: 'all' | 'in_progress' | 'done' | 'overdue') => {
    if (preset === 'all') {
      setFilters((prev) => ({ ...prev, status: 'all', overdueOnly: false }));
    } else if (preset === 'overdue') {
      setFilters((prev) => ({
        ...prev,
        status: 'all',
        overdueOnly: !prev.overdueOnly,
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        overdueOnly: false,
        status: prev.status === preset ? 'all' : preset,
      }));
    }
  };

  const handleCreateTask = async (payload: CreateTaskPayload) => {
    const created = await api.createTask(payload);
    await loadData(filters);
    showToast({ text: `Created "${created.title}"`, tone: 'success' });
  };

  const handleUpdateTask = async (id: string, patch: UpdateTaskPayload) => {
    try {
      const updated = await api.updateTask(id, patch);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      const nextStats = await api.fetchStats();
      setStats(nextStats);
      if (patch.status && Object.keys(patch).length === 1) {
        await loadData(filters);
      }
    } catch (err) {
      showToast({
        text: err instanceof Error ? err.message : 'Failed to update task',
        tone: 'error',
      });
    }
  };

  const handleDeleteTask = async (task: Task) => {
    try {
      await api.deleteTask(task.id);
      if (selectedTaskId === task.id) setSelectedTaskId(null);
      await loadData(filters);
      showToast({
        text: `Deleted "${task.title}"`,
        tone: 'info',
        undoLabel: 'Undo',
        onUndo: async () => {
          await api.createTask({
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            category: task.category,
            dueDate: task.dueDate,
            subtasks: task.subtasks,
          });
          await loadData(filters);
        },
      });
    } catch (err) {
      showToast({
        text: err instanceof Error ? err.message : 'Failed to delete task',
        tone: 'error',
      });
    }
  };

  const handleClearCompleted = async () => {
    try {
      const removed = await api.clearCompletedTasks();
      await loadData(filters);
      showToast({
        text: `Cleared ${removed} completed ${removed === 1 ? 'task' : 'tasks'}`,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        text: err instanceof Error ? err.message : 'Failed to clear completed tasks',
        tone: 'error',
      });
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <h1 className="brand-title">TaskFlow</h1>
            <p className="brand-subtitle">Create, organize, and track your work</p>
          </div>
        </div>

        <div className="topbar-right">
          <span className="shortcut-hint" aria-hidden="true">
            Press <kbd>N</kbd> for new task · <kbd>/</kbd> to search
          </span>
        </div>
      </header>

      <main className="main-content">
        {errorBanner && (
          <div className="alert-error" role="alert">
            {errorBanner}
          </div>
        )}

        <StatsStrip
          stats={stats}
          overdueActive={filters.overdueOnly}
          statusFilter={filters.status}
          onQuickFilter={handleQuickStatFilter}
        />

        <Toolbar
          filters={filters}
          categories={stats.categories}
          viewMode={viewMode}
          completedCount={stats.completed}
          searchInputRef={searchInputRef}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          onViewModeChange={setViewMode}
          onOpenCreate={() => {
            setCreateInitialStatus('todo');
            setCreateOpen(true);
          }}
          onClearCompleted={handleClearCompleted}
        />

        {loading ? (
          <div className="loading-state">Loading tasks...</div>
        ) : viewMode === 'board' ? (
          <BoardView
            tasks={tasks}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onStatusChange={(id, status) => handleUpdateTask(id, { status })}
            onQuickAddInColumn={(status) => {
              setCreateInitialStatus(status);
              setCreateOpen(true);
            }}
          />
        ) : viewMode === 'list' ? (
          <ListView
            tasks={tasks}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onUpdateTask={(id, patch) => handleUpdateTask(id, patch)}
            onDeleteTask={handleDeleteTask}
          />
        ) : (
          <TimelineView
            tasks={tasks}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onStatusChange={(id, status) => handleUpdateTask(id, { status })}
          />
        )}
      </main>

      <QuickCreateModal
        isOpen={createOpen}
        initialStatus={createInitialStatus}
        existingCategories={stats.categories}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateTask}
      />

      <TaskDrawer
        task={selectedTask}
        existingCategories={stats.categories}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
