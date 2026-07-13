import { useCallback, useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from '../api/client'
import { clearCompleted, createTask, deleteTask, getStats, listTasks, updateTask } from '../api/tasks'
import type { Task, TaskFilters, TaskWrite } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import FilterBar from '../components/FilterBar'
import QuickAdd from '../components/QuickAdd'
import StatsBar from '../components/StatsBar'
import TaskCard from '../components/TaskCard'
import TaskFormModal from '../components/TaskFormModal'
import Toast from '../components/Toast'
import { groupTasks, todayISO } from '../lib/dates'

const DEFAULT_FILTERS: TaskFilters = {
  status: 'all',
  priority: 'all',
  search: '',
  sortBy: 'dueDate',
  sortDir: 'asc',
}

const SORT_LABELS: Record<TaskFilters['sortBy'], string> = {
  dueDate: 'due date',
  createdAt: 'date created',
  priority: 'priority',
  title: 'title',
}

type ModalState = { kind: 'create'; draftTitle: string } | { kind: 'edit'; task: Task } | null
type ConfirmState = { kind: 'delete'; task: Task } | { kind: 'clear' } | null
type ToastState = { message: string; tone: 'info' | 'error' } | null

function toWrite(task: Task): TaskWrite {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
  }
}

export default function TasksPage() {
  const { email, signOut } = useAuth()
  const queryClient = useQueryClient()
  const today = todayISO()

  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS)
  const [searchInput, setSearchInput] = useState('')
  const [draft, setDraft] = useState('')
  const [modal, setModal] = useState<ModalState>(null)
  const [confirm, setConfirm] = useState<ConfirmState>(null)
  const [toast, setToast] = useState<ToastState>(null)
  const dismissToast = useCallback(() => setToast(null), [])

  // Debounce the search box into the server-side filter.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) => (current.search === searchInput ? current : { ...current, search: searchInput }))
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  function resetFilters() {
    setFilters(DEFAULT_FILTERS)
    setSearchInput('')
  }

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'list', filters],
    queryFn: () => listTasks(filters),
    placeholderData: keepPreviousData,
  })
  const statsQuery = useQuery({
    queryKey: ['tasks', 'stats', today],
    queryFn: () => getStats(today),
  })

  // Refetch on settle (not just success): a failed mutation usually means the client's
  // view is stale (e.g. deleting a task already removed elsewhere), so resync either way.
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['tasks'] })
  const createMutation = useMutation({ mutationFn: createTask, onSettled: invalidate })
  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: TaskWrite }) => updateTask(id, input),
    onSettled: invalidate,
  })
  const deleteMutation = useMutation({ mutationFn: deleteTask, onSettled: invalidate })
  const clearMutation = useMutation({ mutationFn: clearCompleted, onSettled: invalidate })

  // Quick add is opinionated on purpose: due today, medium priority, still to do.
  // Anything else is a job for the detailed form.
  async function handleQuickAdd(title: string) {
    try {
      await createMutation.mutateAsync({
        title,
        description: null,
        status: 'pending',
        priority: 'medium',
        dueDate: today,
      })
      setDraft('')
      setToast({ message: 'Task added for today.', tone: 'info' })
    } catch (err) {
      setToast({ message: errorMessage(err), tone: 'error' })
      throw err // QuickAdd keeps the typed title when the save fails
    }
  }

  // Thrown errors are handled inside the modal so field-level messages can be shown.
  async function handleModalSubmit(input: TaskWrite) {
    if (modal?.kind === 'edit') {
      await updateMutation.mutateAsync({ id: modal.task.id, input })
    } else {
      await createMutation.mutateAsync(input)
      setDraft('') // the draft was consumed by this task; a stale one would create duplicates
    }
  }

  async function handleToggle(task: Task) {
    const markingDone = task.status !== 'done'
    try {
      await updateMutation.mutateAsync({
        id: task.id,
        input: { ...toWrite(task), status: markingDone ? 'done' : 'pending' },
      })
      setToast({
        message: markingDone ? `Done: “${task.title}”` : `Reopened: “${task.title}”`,
        tone: 'info',
      })
    } catch (err) {
      setToast({ message: errorMessage(err), tone: 'error' })
    }
  }

  async function handleConfirm() {
    if (!confirm) return
    try {
      if (confirm.kind === 'delete') {
        await deleteMutation.mutateAsync(confirm.task.id)
        setToast({ message: 'Task deleted.', tone: 'info' })
      } else {
        const { deleted } = await clearMutation.mutateAsync()
        setToast({
          message: deleted === 1 ? '1 completed task cleared.' : `${deleted} completed tasks cleared.`,
          tone: 'info',
        })
      }
      setConfirm(null)
    } catch (err) {
      setConfirm(null)
      setToast({ message: errorMessage(err), tone: 'error' })
    }
  }

  const tasks = tasksQuery.data ?? []
  // Due-date groups would override any other sort, making the sort control look broken.
  // So group only when sorting by due date; otherwise show one flat, genuinely sorted list.
  const groups: { key: string; label: string; tasks: Task[] }[] =
    filters.sortBy === 'dueDate'
      ? groupTasks(tasks, today, filters.sortDir === 'desc')
      : [{ key: 'all', label: `Sorted by ${SORT_LABELS[filters.sortBy]}`, tasks }]
  const hasActiveFilters =
    filters.status !== 'all' || filters.priority !== 'all' || filters.search.trim() !== ''
  const confirmBusy = deleteMutation.isPending || clearMutation.isPending

  const dateLine = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="app-shell">
      <header className="app-nav">
        <span className="wordmark">
          Ledger<span className="wordmark-dot">.</span>
        </span>
        <div className="nav-user">
          <span className="nav-email">{email}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>

      <section className="stats-band">
        <div className="container">
          <p className="stats-date">{dateLine}</p>
          <StatsBar stats={statsQuery.data} />
          {statsQuery.isError && (
            <p className="stats-band-error" role="alert">
              Couldn't load the numbers.{' '}
              <button type="button" className="link-button link-button-on-dark" onClick={() => statsQuery.refetch()}>
                Try again
              </button>
            </p>
          )}
        </div>
      </section>

      <main className="container main-area">
        <QuickAdd
          value={draft}
          onChange={setDraft}
          onAdd={handleQuickAdd}
          onMore={() => setModal({ kind: 'create', draftTitle: draft.trim() })}
        />

        <FilterBar
          filters={filters}
          search={searchInput}
          onSearchChange={setSearchInput}
          onChange={setFilters}
          doneCount={statsQuery.data?.done ?? 0}
          onClearCompleted={() => setConfirm({ kind: 'clear' })}
        />

        {tasksQuery.isPending ? (
          <div className="skeleton-list" aria-label="Loading tasks">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        ) : tasksQuery.isError ? (
          <div className="banner banner-error list-banner" role="alert">
            <span>{errorMessage(tasksQuery.error)}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => tasksQuery.refetch()}>
              Try again
            </button>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">{hasActiveFilters ? 'Nothing matches.' : 'A clean slate.'}</p>
            <p className="empty-copy">
              {hasActiveFilters ? (
                <>
                  Try different filters, or{' '}
                  <button type="button" className="link-button" onClick={resetFilters}>
                    clear them
                  </button>
                  .
                </>
              ) : (
                'Add your first task above and give the day some shape.'
              )}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.key} className="task-group">
              <h2 className={`group-label${group.key === 'overdue' ? ' group-label-alert' : ''}`}>
                {group.label} <span className="group-count">{group.tasks.length}</span>
              </h2>
              <ul className="task-list">
                {group.tasks.map((task, index) => (
                  <li key={task.id} className="rise" style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}>
                    <TaskCard
                      task={task}
                      today={today}
                      onToggle={() => handleToggle(task)}
                      onEdit={() => setModal({ kind: 'edit', task })}
                      onDelete={() => setConfirm({ kind: 'delete', task })}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>

      {modal && (
        <TaskFormModal
          heading={modal.kind === 'edit' ? 'Edit task' : 'New task'}
          submitLabel={modal.kind === 'edit' ? 'Save changes' : 'Add task'}
          initial={modal.kind === 'edit' ? toWrite(modal.task) : { title: modal.draftTitle }}
          onSubmit={handleModalSubmit}
          onClose={() => setModal(null)}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.kind === 'delete' ? 'Delete this task?' : 'Clear completed tasks?'}
          body={
            confirm.kind === 'delete'
              ? `“${confirm.task.title}” will be gone for good. There is no undo.`
              : 'Every task marked as done will be removed. There is no undo.'
          }
          confirmLabel={confirm.kind === 'delete' ? 'Delete task' : 'Clear completed'}
          busy={confirmBusy}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
