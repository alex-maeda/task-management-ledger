import { useState } from 'react'
import type { FormEvent } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
  onAdd: (title: string) => Promise<void>
  onMore: () => void
}

/** Controlled by the parent so the draft can be cleared no matter which path creates the task. */
export default function QuickAdd({ value, onChange, onAdd, onMore }: Props) {
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) {
      setHint('Give the task a name first.')
      return
    }

    setBusy(true)
    setHint(null)
    try {
      await onAdd(trimmed)
    } catch {
      // The parent surfaced the error and keeps the typed title so nothing is lost.
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="quick-add-wrap">
      <form className="quick-add" onSubmit={handleSubmit}>
        <input
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            if (hint) setHint(null)
          }}
          placeholder="Add a task…"
          aria-label="New task title"
          maxLength={200}
        />
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onMore}
          title="Detailed add: set the description, due date, priority and status yourself"
        >
          Detailed add
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy}
          title="Quick add: creates the task straight away, due today, medium priority, still to do"
        >
          {busy ? 'Adding…' : 'Add task'}
        </button>
      </form>
      {hint && <p className="field-error">{hint}</p>}
    </div>
  )
}
