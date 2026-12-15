export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ViewMode = 'board' | 'list' | 'timeline';
export type SortMode = 'position' | 'dueDate' | 'priority' | 'updated' | 'created';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskActivity {
  id: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  dueDate: string | null;
  subtasks: Subtask[];
  position: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  activity: TaskActivity[];
}

export interface TaskStats {
  total: number;
  completed: number;
  active: number;
  overdue: number;
  dueToday: number;
  completionRate: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  categories: string[];
}

export interface FilterState {
  q: string;
  status: TaskStatus | 'all';
  priority: TaskPriority | 'all';
  category: string;
  overdueOnly: boolean;
  sort: SortMode;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  category?: string;
  dueDate?: string | null;
  subtasks?: Array<{ id?: string; title: string; completed?: boolean }>;
}

export type UpdateTaskPayload = Partial<CreateTaskPayload> & {
  position?: number;
};

export const STATUS_META: Record<
  TaskStatus,
  { label: string; shortLabel: string; colorClass: string }
> = {
  todo: { label: 'To Do', shortLabel: 'To Do', colorClass: 'status-todo' },
  in_progress: { label: 'In Progress', shortLabel: 'In Progress', colorClass: 'status-progress' },
  review: { label: 'In Review', shortLabel: 'Review', colorClass: 'status-review' },
  done: { label: 'Done', shortLabel: 'Done', colorClass: 'status-done' },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; colorClass: string }
> = {
  low: { label: 'Low', colorClass: 'priority-low' },
  medium: { label: 'Medium', colorClass: 'priority-medium' },
  high: { label: 'High', colorClass: 'priority-high' },
  urgent: { label: 'Urgent', colorClass: 'priority-urgent' },
};

export const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];
export const PRIORITY_ORDER: TaskPriority[] = ['urgent', 'high', 'medium', 'low'];
