import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const VALID_STATUSES = ['todo', 'in_progress', 'review', 'done'];
export const VALID_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'In Review',
  done: 'Done',
};

const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

function offsetDateISO(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayLocalISO() {
  return offsetDateISO(0);
}

export function normalizeDueDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ValidationError('dueDate must be YYYY-MM-DD or null');
  }
  return value;
}

export function normalizeSubtasks(subtasks) {
  if (subtasks === undefined) return undefined;
  if (!Array.isArray(subtasks)) {
    throw new ValidationError('subtasks must be an array');
  }
  return subtasks.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new ValidationError(`subtasks[${idx}] must be an object`);
    }
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!title) {
      throw new ValidationError(`subtasks[${idx}].title cannot be empty`);
    }
    return {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : randomUUID(),
      title: title.slice(0, 160),
      completed: Boolean(item.completed),
    };
  });
}

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function createDatabase(dbPath = path.resolve(process.cwd(), 'data', 'taskflow.db'), options = {}) {
  const { seed = true } = options;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'todo',
      priority TEXT NOT NULL DEFAULT 'medium',
      category TEXT NOT NULL DEFAULT 'General',
      due_date TEXT,
      subtasks TEXT NOT NULL DEFAULT '[]',
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS task_activity (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
    CREATE INDEX IF NOT EXISTS idx_activity_task_id ON task_activity(task_id);
  `);

  if (seed) {
    seedInitialDataIfNeeded(db);
  }

  return db;
}

function seedInitialDataIfNeeded(db) {
  const row = db.prepare("SELECT value FROM meta WHERE key = 'seeded'").get();
  if (row) return;

  const seedTasks = [
    {
      title: 'Finalize Q4 product roadmap & sprint goals',
      description:
        'Align engineering, design, and QA milestones for the upcoming release cycle. Confirm capacity estimates and flag dependencies.',
      status: 'in_progress',
      priority: 'urgent',
      category: 'Product',
      dueDate: offsetDateISO(0),
      subtasks: [
        { id: randomUUID(), title: 'Review engineering velocity metrics', completed: true },
        { id: randomUUID(), title: 'Confirm design handoff dates', completed: true },
        { id: randomUUID(), title: 'Publish final roadmap deck', completed: false },
      ],
    },
    {
      title: 'Fix authentication token refresh edge case',
      description:
        'Users idle for >30 minutes occasionally hit a 401 before silent refresh completes. Add request queueing during refresh.',
      status: 'review',
      priority: 'high',
      category: 'Engineering',
      dueDate: offsetDateISO(-1),
      subtasks: [
        { id: randomUUID(), title: 'Reproduce race condition in test suite', completed: true },
        { id: randomUUID(), title: 'Implement single-flight refresh lock', completed: true },
        { id: randomUUID(), title: 'Verify staging smoke tests', completed: false },
      ],
    },
    {
      title: 'Design accessible keyboard shortcuts cheat sheet',
      description:
        'Add quick-navigation hints and ensure all interactive drawers and dropdowns support Escape and Tab trapping.',
      status: 'todo',
      priority: 'medium',
      category: 'Design',
      dueDate: offsetDateISO(2),
      subtasks: [
        { id: randomUUID(), title: 'Audit focus ring contrast', completed: false },
        { id: randomUUID(), title: 'Document shortcut keys', completed: false },
      ],
    },
    {
      title: 'Prepare customer onboarding email templates',
      description:
        'Draft welcome sequence for self-serve workspaces including Day 1 setup checklist and Day 7 tips.',
      status: 'todo',
      priority: 'low',
      category: 'Operations',
      dueDate: offsetDateISO(5),
      subtasks: [],
    },
    {
      title: 'Set up automated nightly database backups',
      description:
        'Configure encrypted snapshot retention (30 days) and verify restore drill documentation.',
      status: 'done',
      priority: 'high',
      category: 'Engineering',
      dueDate: offsetDateISO(-2),
      subtasks: [
        { id: randomUUID(), title: 'Enable automated snapshots', completed: true },
        { id: randomUUID(), title: 'Run test restore verification', completed: true },
      ],
    },
  ];

  for (const item of seedTasks) {
    createTask(db, item);
  }

  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('seeded', 'true')").run();
}

function hydrateTask(row, activityRows = []) {
  let parsedSubtasks = [];
  try {
    parsedSubtasks = JSON.parse(row.subtasks || '[]');
  } catch {
    parsedSubtasks = [];
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    category: row.category,
    dueDate: row.due_date,
    subtasks: parsedSubtasks,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
    activity: activityRows.map((a) => ({
      id: a.id,
      action: a.action,
      details: a.details,
      createdAt: a.created_at,
    })),
  };
}

function addActivity(db, taskId, action, details, createdAt = new Date().toISOString()) {
  db.prepare(
    'INSERT INTO task_activity (id, task_id, action, details, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(randomUUID(), taskId, action, details, createdAt);
}

export function listTasks(db, filters = {}) {
  const { status, priority, category, q, overdue, sort = 'position' } = filters;
  const conditions = [];
  const params = [];

  if (status && status !== 'all') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (priority && priority !== 'all') {
    conditions.push('priority = ?');
    params.push(priority);
  }
  if (category && category !== 'all') {
    conditions.push('LOWER(category) = LOWER(?)');
    params.push(category);
  }
  if (overdue === 'true' || overdue === true) {
    conditions.push("due_date IS NOT NULL AND due_date < ? AND status != 'done'");
    params.push(todayLocalISO());
  }
  if (q && typeof q === 'string' && q.trim()) {
    const pattern = `%${q.trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?)'
    );
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'position ASC, updated_at DESC';
  if (sort === 'dueDate') {
    orderBy = 'CASE WHEN due_date IS NULL THEN 1 ELSE 0 END, due_date ASC, updated_at DESC';
  } else if (sort === 'priority') {
    orderBy =
      "CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ASC, updated_at DESC";
  } else if (sort === 'updated') {
    orderBy = 'updated_at DESC';
  } else if (sort === 'created') {
    orderBy = 'created_at DESC';
  }

  const rows = db.prepare(`SELECT * FROM tasks ${whereClause} ORDER BY ${orderBy}`).all(...params);
  if (rows.length === 0) return [];

  const activityByTask = new Map();
  const allActivities = db
    .prepare('SELECT * FROM task_activity ORDER BY created_at DESC')
    .all();
  for (const act of allActivities) {
    if (!activityByTask.has(act.task_id)) {
      activityByTask.set(act.task_id, []);
    }
    activityByTask.get(act.task_id).push(act);
  }

  return rows.map((row) => hydrateTask(row, activityByTask.get(row.id) || []));
}

export function getTaskById(db, id) {
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!row) return null;
  const activities = db
    .prepare('SELECT * FROM task_activity WHERE task_id = ? ORDER BY created_at DESC')
    .all(id);
  return hydrateTask(row, activities);
}

export function createTask(db, input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Request body must be an object');
  }
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (!title) {
    throw new ValidationError('Task title is required');
  }
  if (title.length > 200) {
    throw new ValidationError('Task title must be 200 characters or fewer');
  }

  const status = input.status ?? 'todo';
  if (!VALID_STATUSES.includes(status)) {
    throw new ValidationError(`Invalid status. Expected one of: ${VALID_STATUSES.join(', ')}`);
  }

  const priority = input.priority ?? 'medium';
  if (!VALID_PRIORITIES.includes(priority)) {
    throw new ValidationError(
      `Invalid priority. Expected one of: ${VALID_PRIORITIES.join(', ')}`
    );
  }

  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const category =
    typeof input.category === 'string' && input.category.trim()
      ? input.category.trim().slice(0, 40)
      : 'General';
  const dueDate = normalizeDueDate(input.dueDate);
  const subtasks = normalizeSubtasks(input.subtasks) ?? [];

  const maxPosRow = db
    .prepare('SELECT COALESCE(MAX(position), -1) AS maxPos FROM tasks WHERE status = ?')
    .get(status);
  const position = typeof input.position === 'number' ? input.position : maxPosRow.maxPos + 1;

  const id = randomUUID();
  const now = new Date().toISOString();
  const completedAt = status === 'done' ? now : null;

  db.prepare(
    `INSERT INTO tasks (
      id, title, description, status, priority, category, due_date,
      subtasks, position, created_at, updated_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    title,
    description,
    status,
    priority,
    category,
    dueDate,
    JSON.stringify(subtasks),
    position,
    now,
    now,
    completedAt
  );

  addActivity(db, id, 'created', `Created in ${STATUS_LABELS[status]} (${PRIORITY_LABELS[priority]} priority)`, now);

  return getTaskById(db, id);
}

export function updateTask(db, id, patch) {
  const existing = getTaskById(db, id);
  if (!existing) return null;
  if (!patch || typeof patch !== 'object') {
    throw new ValidationError('Patch body must be an object');
  }

  const next = {
    title: existing.title,
    description: existing.description,
    status: existing.status,
    priority: existing.priority,
    category: existing.category,
    dueDate: existing.dueDate,
    subtasks: existing.subtasks,
    position: existing.position,
    completedAt: existing.completedAt,
  };

  const changes = [];

  if (patch.title !== undefined) {
    const title = typeof patch.title === 'string' ? patch.title.trim() : '';
    if (!title) throw new ValidationError('Task title cannot be empty');
    if (title.length > 200) throw new ValidationError('Task title must be 200 characters or fewer');
    if (title !== existing.title) {
      next.title = title;
      changes.push({ action: 'edited', details: 'Updated task title' });
    }
  }

  if (patch.description !== undefined) {
    if (typeof patch.description !== 'string') {
      throw new ValidationError('description must be a string');
    }
    const desc = patch.description.trim();
    if (desc !== existing.description) {
      next.description = desc;
      changes.push({ action: 'edited', details: 'Updated notes & description' });
    }
  }

  if (patch.status !== undefined) {
    if (!VALID_STATUSES.includes(patch.status)) {
      throw new ValidationError(`Invalid status. Expected one of: ${VALID_STATUSES.join(', ')}`);
    }
    if (patch.status !== existing.status) {
      next.status = patch.status;
      next.completedAt = patch.status === 'done' ? new Date().toISOString() : null;
      changes.push({
        action: 'status',
        details: `Moved from ${STATUS_LABELS[existing.status]} to ${STATUS_LABELS[patch.status]}`,
      });
    }
  }

  if (patch.priority !== undefined) {
    if (!VALID_PRIORITIES.includes(patch.priority)) {
      throw new ValidationError(
        `Invalid priority. Expected one of: ${VALID_PRIORITIES.join(', ')}`
      );
    }
    if (patch.priority !== existing.priority) {
      next.priority = patch.priority;
      changes.push({
        action: 'priority',
        details: `Priority changed from ${PRIORITY_LABELS[existing.priority]} to ${PRIORITY_LABELS[patch.priority]}`,
      });
    }
  }

  if (patch.category !== undefined) {
    const cat =
      typeof patch.category === 'string' && patch.category.trim()
        ? patch.category.trim().slice(0, 40)
        : 'General';
    if (cat !== existing.category) {
      next.category = cat;
      changes.push({ action: 'category', details: `Tag set to ${cat}` });
    }
  }

  if (patch.dueDate !== undefined) {
    const dueDate = normalizeDueDate(patch.dueDate);
    if (dueDate !== existing.dueDate) {
      next.dueDate = dueDate;
      changes.push({
        action: 'due_date',
        details: dueDate ? `Due date set to ${dueDate}` : 'Due date cleared',
      });
    }
  }

  if (patch.subtasks !== undefined) {
    const subtasks = normalizeSubtasks(patch.subtasks);
    if (JSON.stringify(subtasks) !== JSON.stringify(existing.subtasks)) {
      next.subtasks = subtasks;
      const doneCount = subtasks.filter((s) => s.completed).length;
      changes.push({
        action: 'subtasks',
        details: `Checklist updated (${doneCount}/${subtasks.length} completed)`,
      });
    }
  }

  if (patch.position !== undefined) {
    if (typeof patch.position !== 'number' || Number.isNaN(patch.position)) {
      throw new ValidationError('position must be a number');
    }
    next.position = patch.position;
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE tasks SET
      title = ?, description = ?, status = ?, priority = ?, category = ?,
      due_date = ?, subtasks = ?, position = ?, updated_at = ?, completed_at = ?
     WHERE id = ?`
  ).run(
    next.title,
    next.description,
    next.status,
    next.priority,
    next.category,
    next.dueDate,
    JSON.stringify(next.subtasks),
    next.position,
    now,
    next.completedAt,
    id
  );

  for (const c of changes) {
    addActivity(db, id, c.action, c.details, now);
  }

  return getTaskById(db, id);
}

export function deleteTask(db, id) {
  const existing = getTaskById(db, id);
  if (!existing) return null;
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  return existing;
}

export function clearCompletedTasks(db) {
  const info = db.prepare("DELETE FROM tasks WHERE status = 'done'").run();
  return Number(info.changes ?? 0);
}

export function getStats(db) {
  const today = todayLocalISO();
  const all = db.prepare('SELECT status, priority, category, due_date FROM tasks').all();

  const byStatus = { todo: 0, in_progress: 0, review: 0, done: 0 };
  const byPriority = { low: 0, medium: 0, high: 0, urgent: 0 };
  const categoriesSet = new Set();
  let overdue = 0;
  let dueToday = 0;

  for (const row of all) {
    if (byStatus[row.status] !== undefined) byStatus[row.status] += 1;
    if (byPriority[row.priority] !== undefined) byPriority[row.priority] += 1;
    if (row.category) categoriesSet.add(row.category);
    if (row.due_date && row.status !== 'done') {
      if (row.due_date < today) overdue += 1;
      else if (row.due_date === today) dueToday += 1;
    }
  }

  const total = all.length;
  const completed = byStatus.done;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    active: total - completed,
    overdue,
    dueToday,
    completionRate,
    byStatus,
    byPriority,
    categories: Array.from(categoriesSet).sort((a, b) => a.localeCompare(b)),
  };
}
