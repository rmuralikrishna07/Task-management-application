import type { Task, TaskStatus } from '../types';
import { addDaysLocalISO, todayLocalISO } from '../utils/date';
import { TaskCard } from './TaskCard';

interface TimelineViewProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

interface Bucket {
  id: string;
  label: string;
  accentClass: string;
  items: Task[];
}

export function TimelineView({
  tasks,
  onSelectTask,
  onStatusChange,
}: TimelineViewProps) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">No tasks in timeline</p>
        <p className="empty-state-sub">
          Adjust your filters or add a task with a due date to track upcoming deadlines.
        </p>
      </div>
    );
  }

  const today = todayLocalISO();
  const nextWeek = addDaysLocalISO(7);

  const buckets: Bucket[] = [
    { id: 'overdue', label: 'Overdue', accentClass: 'bucket-danger', items: [] },
    { id: 'today', label: 'Due Today', accentClass: 'bucket-warn', items: [] },
    { id: 'week', label: 'Upcoming (Next 7 Days)', accentClass: 'bucket-brand', items: [] },
    { id: 'later', label: 'Later', accentClass: 'bucket-neutral', items: [] },
    { id: 'unscheduled', label: 'No Due Date', accentClass: 'bucket-neutral', items: [] },
    { id: 'completed', label: 'Completed', accentClass: 'bucket-success', items: [] },
  ];

  for (const task of tasks) {
    if (task.status === 'done') {
      buckets[5].items.push(task);
    } else if (!task.dueDate) {
      buckets[4].items.push(task);
    } else if (task.dueDate < today) {
      buckets[0].items.push(task);
    } else if (task.dueDate === today) {
      buckets[1].items.push(task);
    } else if (task.dueDate <= nextWeek) {
      buckets[2].items.push(task);
    } else {
      buckets[3].items.push(task);
    }
  }

  const nonEmptyBuckets = buckets.filter((b) => b.items.length > 0);

  return (
    <div className="timeline-stack" role="region" aria-label="Task deadline timeline">
      {nonEmptyBuckets.map((bucket) => (
        <section key={bucket.id} className="timeline-bucket">
          <header className="timeline-bucket-header">
            <span className={`bucket-indicator ${bucket.accentClass}`} aria-hidden="true" />
            <h2 className="timeline-bucket-title">{bucket.label}</h2>
            <span className="column-count">{bucket.items.length}</span>
          </header>
          <div className="timeline-cards-grid">
            {bucket.items.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onSelect={onSelectTask}
                onStatusChange={onStatusChange}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
