export type DueUrgency = 'none' | 'overdue' | 'today' | 'soon' | 'upcoming' | 'done';

export function todayLocalISO(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysLocalISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getDueUrgency(dueDate: string | null, status: string): DueUrgency {
  if (!dueDate) return 'none';
  if (status === 'done') return 'done';
  const today = todayLocalISO();
  if (dueDate < today) return 'overdue';
  if (dueDate === today) return 'today';
  const soonCutoff = addDaysLocalISO(3);
  if (dueDate <= soonCutoff) return 'soon';
  return 'upcoming';
}

export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return 'No due date';
  const today = todayLocalISO();
  const tomorrow = addDaysLocalISO(1);
  const yesterday = addDaysLocalISO(-1);

  if (dueDate === today) return 'Today';
  if (dueDate === tomorrow) return 'Tomorrow';
  if (dueDate === yesterday) return 'Yesterday';

  const date = parseLocalDate(dueDate);
  const currentYear = new Date().getFullYear();
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== currentYear ? { year: 'numeric' } : {}),
  });
}

export function formatTimestamp(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
