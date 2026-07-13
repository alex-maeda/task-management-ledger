import type { SortField, TaskFilters, TaskPriority, TaskStatus } from '../api/types'

interface Props {
  filters: TaskFilters
  search: string
  onSearchChange: (value: string) => void
  onChange: (filters: TaskFilters) => void
  doneCount: number
  onClearCompleted: () => void
}

const STATUS_OPTIONS: { value: TaskStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'To do' },
  { value: 'inProgress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

export default function FilterBar({ filters, search, onSearchChange, onChange, doneCount, onClearCompleted }: Props) {
  return (
    <div className="filter-bar">
      <div className="filter-pills" role="group" aria-label="Filter by status">
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`pill${filters.status === option.value ? ' pill-active' : ''}`}
            aria-pressed={filters.status === option.value}
            onClick={() => onChange({ ...filters, status: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>

      <input
        className="filter-search"
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search tasks…"
        aria-label="Search tasks"
      />

      <div className="filter-controls">
        <select
          value={filters.priority}
          onChange={(e) => onChange({ ...filters, priority: e.target.value as TaskPriority | 'all' })}
          aria-label="Filter by priority"
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={filters.sortBy}
          onChange={(e) => onChange({ ...filters, sortBy: e.target.value as SortField })}
          aria-label="Sort by"
        >
          <option value="dueDate">Sort · Due date</option>
          <option value="createdAt">Sort · Created</option>
          <option value="priority">Sort · Priority</option>
          <option value="title">Sort · Title</option>
        </select>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange({ ...filters, sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc' })}
          aria-label={`Sort direction: ${filters.sortDir === 'asc' ? 'ascending' : 'descending'}`}
          title="Toggle sort direction"
        >
          {filters.sortDir === 'asc' ? '↑' : '↓'}
        </button>

        {doneCount > 0 && (
          <button type="button" className="btn btn-ghost btn-sm btn-danger-text" onClick={onClearCompleted}>
            Clear completed · {doneCount}
          </button>
        )}
      </div>
    </div>
  )
}
