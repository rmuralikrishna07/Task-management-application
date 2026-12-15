import {
  CalendarClock,
  Kanban,
  List,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  FilterState,
  SortMode,
  TaskPriority,
  TaskStatus,
  ViewMode,
} from '../types';
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META, STATUS_ORDER } from '../types';

interface ToolbarProps {
  filters: FilterState;
  categories: string[];
  viewMode: ViewMode;
  completedCount: number;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onFilterChange: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onViewModeChange: (mode: ViewMode) => void;
  onOpenCreate: () => void;
  onClearCompleted: () => void;
}

export function Toolbar({
  filters,
  categories,
  viewMode,
  completedCount,
  searchInputRef,
  onFilterChange,
  onResetFilters,
  onViewModeChange,
  onOpenCreate,
  onClearCompleted,
}: ToolbarProps) {
  const hasActiveFilters =
    Boolean(filters.q.trim()) ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.overdueOnly;

  return (
    <section className="toolbar" aria-label="Task controls and filters">
      <div className="toolbar-row">
        <div className="search-box">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            className="search-input"
            value={filters.q}
            onChange={(e) => onFilterChange({ q: e.target.value })}
            placeholder="Search tasks, notes, or tags... (Press /)"
            aria-label="Search tasks"
          />
        </div>

        <div className="toolbar-actions">
          <div className="view-switcher" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-btn ${viewMode === 'board' ? 'active' : ''}`}
              onClick={() => onViewModeChange('board')}
            >
              <Kanban size={15} aria-hidden="true" />
              <span>Board</span>
            </button>
            <button
              type="button"
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => onViewModeChange('list')}
            >
              <List size={15} aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              className={`view-btn ${viewMode === 'timeline' ? 'active' : ''}`}
              onClick={() => onViewModeChange('timeline')}
            >
              <CalendarClock size={15} aria-hidden="true" />
              <span>Timeline</span>
            </button>
          </div>

          <button type="button" className="btn btn-primary" onClick={onOpenCreate}>
            <Plus size={16} aria-hidden="true" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      <div className="toolbar-filters">
        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-status">
            Status
          </label>
          <select
            id="filter-status"
            className="filter-select"
            value={filters.status}
            onChange={(e) =>
              onFilterChange({ status: e.target.value as TaskStatus | 'all' })
            }
          >
            <option value="all">All Statuses</option>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-priority">
            Priority
          </label>
          <select
            id="filter-priority"
            className="filter-select"
            value={filters.priority}
            onChange={(e) =>
              onFilterChange({ priority: e.target.value as TaskPriority | 'all' })
            }
          >
            <option value="all">All Priorities</option>
            {PRIORITY_ORDER.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_META[p].label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-category">
            Tag
          </label>
          <select
            id="filter-category"
            className="filter-select"
            value={filters.category}
            onChange={(e) => onFilterChange({ category: e.target.value })}
          >
            <option value="all">All Tags</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="filter-sort">
            Sort
          </label>
          <select
            id="filter-sort"
            className="filter-select"
            value={filters.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value as SortMode })}
          >
            <option value="position">Board Order</option>
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority</option>
            <option value="updated">Recently Updated</option>
            <option value="created">Newest First</option>
          </select>
        </div>

        <button
          type="button"
          className={`chip-toggle ${filters.overdueOnly ? 'active' : ''}`}
          onClick={() => onFilterChange({ overdueOnly: !filters.overdueOnly })}
          aria-pressed={filters.overdueOnly}
        >
          Overdue Only
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onResetFilters}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}

        {completedCount > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm ml-auto"
            onClick={onClearCompleted}
            title="Remove all tasks marked Done"
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>Clear Done ({completedCount})</span>
          </button>
        )}
      </div>
    </section>
  );
}
