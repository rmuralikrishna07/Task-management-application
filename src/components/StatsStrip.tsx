import { AlertTriangle, CheckCircle2, Clock, Layers } from 'lucide-react';
import type { TaskStats } from '../types';

interface StatsStripProps {
  stats: TaskStats;
  overdueActive: boolean;
  statusFilter: string;
  onQuickFilter: (preset: 'all' | 'in_progress' | 'done' | 'overdue') => void;
}

export function StatsStrip({
  stats,
  overdueActive,
  statusFilter,
  onQuickFilter,
}: StatsStripProps) {
  return (
    <section className="stats-strip" aria-label="Task metrics overview">
      <button
        type="button"
        className={`stat-card ${!overdueActive && statusFilter === 'all' ? 'stat-card-active' : ''}`}
        onClick={() => onQuickFilter('all')}
      >
        <div className="stat-header">
          <span className="stat-label">Completion Progress</span>
          <Layers size={16} className="stat-icon stat-icon-brand" aria-hidden="true" />
        </div>
        <div className="stat-value-row">
          <span className="stat-value">{stats.completionRate}%</span>
          <span className="stat-sub">
            {stats.completed} / {stats.total} tasks
          </span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div
            className="progress-fill"
            style={{ width: `${stats.completionRate}%` }}
          />
        </div>
      </button>

      <button
        type="button"
        className={`stat-card ${statusFilter === 'in_progress' && !overdueActive ? 'stat-card-active' : ''}`}
        onClick={() => onQuickFilter('in_progress')}
      >
        <div className="stat-header">
          <span className="stat-label">In Progress</span>
          <Clock size={16} className="stat-icon stat-icon-info" aria-hidden="true" />
        </div>
        <div className="stat-value-row">
          <span className="stat-value">{stats.byStatus.in_progress}</span>
          <span className="stat-sub">
            {stats.byStatus.review} in review
          </span>
        </div>
      </button>

      <button
        type="button"
        className={`stat-card ${statusFilter === 'done' && !overdueActive ? 'stat-card-active' : ''}`}
        onClick={() => onQuickFilter('done')}
      >
        <div className="stat-header">
          <span className="stat-label">Completed</span>
          <CheckCircle2 size={16} className="stat-icon stat-icon-success" aria-hidden="true" />
        </div>
        <div className="stat-value-row">
          <span className="stat-value">{stats.completed}</span>
          <span className="stat-sub">{stats.dueToday} due today</span>
        </div>
      </button>

      <button
        type="button"
        className={`stat-card ${overdueActive ? 'stat-card-active stat-card-danger' : ''}`}
        onClick={() => onQuickFilter('overdue')}
      >
        <div className="stat-header">
          <span className="stat-label">Overdue</span>
          <AlertTriangle
            size={16}
            className={`stat-icon ${stats.overdue > 0 ? 'stat-icon-danger' : 'stat-icon-muted'}`}
            aria-hidden="true"
          />
        </div>
        <div className="stat-value-row">
          <span className={`stat-value ${stats.overdue > 0 ? 'text-danger' : ''}`}>
            {stats.overdue}
          </span>
          <span className="stat-sub">
            {stats.overdue > 0 ? 'Needs attention' : 'All caught up'}
          </span>
        </div>
      </button>
    </section>
  );
}
