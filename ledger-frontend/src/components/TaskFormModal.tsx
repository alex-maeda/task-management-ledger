import { useState } from 'react'
import type { FormEvent } from 'react'
import { errorMessage, fieldErrorsOf } from '../api/client'
import type { TaskPriority, TaskStatus, TaskWrite } from '../api/types'
import ModalShell from './ModalShell'

interface Props {
  heading: string
  submitLabel: string
  initial: Partial<TaskWrite>
  onSubmit: (input: TaskWrite) => Promise<void>
  onClose: () => void
}

export default function TaskFormModal({ heading, submitLabel, initial, onSubmit, onClose }: Props) {
  const [title, setTitle] = useState(initial.title ?? '')
  const [description, setDescription] = useState(initial.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(initial.status ?? 'pending')
  const [priority, setPriority] = useState<TaskPriority>(initial.priority ?? 'medium')
  const [dueDate, setDueDate] = useState(initial.dueDate ?? '')

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    // Length limits are enforced by the inputs' maxLength and again by the server.
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setFieldErrors({ title: ['Title is required.'] })
      return
    }

    setSaving(true)
    setError(null)
    setFieldErrors({})
    try {
      await onSubmit({
        title: trimmedTitle,
        description: description.trim() || null,
        status,
        priority,
        dueDate: dueDate || null,
      })
      onClose()
    } catch (err) {
      // Field-level messages render under the inputs; the banner covers the rest.
      const fields = fieldErrorsOf(err)
      setFieldErrors(fields)
      setError(Object.keys(fields).length > 0 ? null : errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell label={heading} onClose={onClose}>
      <h2 className="modal-title">{heading}</h2>

      {error && (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="task-title">Title</label>
          <input
            id="task-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs doing?"
            autoFocus
            maxLength={200}
          />
          {fieldErrors.title && <p className="field-error">{fieldErrors.title[0]}</p>}
        </div>

        <div className="field">
          <label htmlFor="task-desc">Description (optional)</label>
          <textarea
            id="task-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Any detail worth remembering."
            rows={3}
            maxLength={2000}
          />
          {fieldErrors.description && <p className="field-error">{fieldErrors.description[0]}</p>}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="task-status">Status</label>
            <select id="task-status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
              <option value="pending">To do</option>
              <option value="inProgress">In progress</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-due">Due date</label>
            <input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            {fieldErrors.dueDate && <p className="field-error">{fieldErrors.dueDate[0]}</p>}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}
