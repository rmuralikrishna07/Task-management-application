import type {
  CreateTaskPayload,
  FilterState,
  Task,
  TaskStats,
  UpdateTaskPayload,
} from './types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchTasks(filters?: Partial<FilterState>): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters?.priority && filters.priority !== 'all') params.set('priority', filters.priority);
  if (filters?.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters?.q?.trim()) params.set('q', filters.q.trim());
  if (filters?.overdueOnly) params.set('overdue', 'true');
  if (filters?.sort) params.set('sort', filters.sort);

  const query = params.toString();
  const data = await request<{ tasks: Task[] }>(`/api/tasks${query ? `?${query}` : ''}`);
  return data.tasks;
}

export async function fetchStats(): Promise<TaskStats> {
  return request<TaskStats>('/api/stats');
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  const data = await request<{ task: Task }>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.task;
}

export async function updateTask(id: string, payload: UpdateTaskPayload): Promise<Task> {
  const data = await request<{ task: Task }>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return data.task;
}

export async function deleteTask(id: string): Promise<Task> {
  const data = await request<{ deleted: Task }>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return data.deleted;
}

export async function clearCompletedTasks(): Promise<number> {
  const data = await request<{ removedCount: number }>('/api/tasks/bulk-clear-completed', {
    method: 'POST',
  });
  return data.removedCount;
}
