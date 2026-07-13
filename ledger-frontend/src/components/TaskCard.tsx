import type { Task } from '../api/types'
import { formatDueDate, formatInstant } from '../lib/dates'

interface Props {
  task: Task
  today: string
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' } as const

export default function TaskCard({ task, today, onToggle, onEdit, onDelete }: Props) {
  const done = task.status === 'done'
  const overdue = !done && task.dueDate !== null && task.dueDate < today

  return (
    <article className={`task-card${done ? ' task-card-done' : ''}`}>
      <button
        type="button"
        className={`toggle${done ? ' toggle-done' : ''}`}
        onClick={onToggle}
        aria-label={done ? `Mark “${task.title}” as not done` : `Mark “${task.title}” as done`}
      >
        {done && (
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d="M2 6.5 4.8 9 10 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      <div className="task-body">
        <p className="task-title">{task.title}</p>
        {task.description && <p className="task-desc">{task.description}</p>}
        <div className="task-meta">
          {done && task.completedAt ? (
            <span className="chip chip-muted">Completed {formatInstant(task.completedAt)}</span>
          ) : (
            task.dueDate && (
              <span className={`chip${overdue ? ' chip-alert' : ''}`}>
                Due {formatDueDate(task.dueDate, today)}
              </span>
            )
          )}
          {!done && task.status === 'inProgress' && <span className="chip chip-progress">In progress</span>}
          <span className={`chip chip-priority-${task.priority}`}>{PRIORITY_LABEL[task.priority]}</span>
        </div>
      </div>

      <div className="task-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}>
          Edit
        </button>
        <button type="button" className="btn btn-ghost btn-sm btn-danger-text" onClick={onDelete}>
          Delete
        </button>
      </div>
    </article>
  )
}
