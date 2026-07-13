import type { Task } from '../api/types'

const pad = (n: number) => String(n).padStart(2, '0')

/** The user's local calendar date as yyyy-MM-dd (never derived via UTC). */
export function todayISO(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  // Anchor at noon so DST transitions cannot shift the calendar day.
  const date = new Date(y, m - 1, d + days, 12)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function formatDueDate(iso: string, today: string): string {
  if (iso === today) return 'Today'
  if (iso === addDays(today, 1)) return 'Tomorrow'
  if (iso === addDays(today, -1)) return 'Yesterday'
  const [y, m, d] = iso.split('-').map(Number)
  const sameYear = y === Number(today.slice(0, 4))
  return new Date(y, m - 1, d, 12).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

/** Formats a UTC instant (e.g. completedAt) as a local calendar date. */
export function formatInstant(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

type GroupKey = 'overdue' | 'today' | 'week' | 'later' | 'nodate' | 'completed'

interface TaskGroup {
  key: GroupKey
  label: string
  tasks: Task[]
}

const GROUP_ORDER: { key: GroupKey; label: string }[] = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Next seven days' },
  { key: 'later', label: 'Later' },
  { key: 'nodate', label: 'No due date' },
  { key: 'completed', label: 'Completed' },
]

/**
 * Buckets tasks by due date relative to the user's local `today`; ISO strings compare
 * lexicographically. Task order inside each bucket is whatever the server returned.
 */
export function groupTasks(tasks: Task[], today: string, reverse = false): TaskGroup[] {
  const buckets: Record<GroupKey, Task[]> = {
    overdue: [], today: [], week: [], later: [], nodate: [], completed: [],
  }
  const weekEnd = addDays(today, 7)

  for (const task of tasks) {
    if (task.status === 'done') buckets.completed.push(task)
    else if (!task.dueDate) buckets.nodate.push(task)
    else if (task.dueDate < today) buckets.overdue.push(task)
    else if (task.dueDate === today) buckets.today.push(task)
    else if (task.dueDate <= weekEnd) buckets.week.push(task)
    else buckets.later.push(task)
  }

  const dated = GROUP_ORDER.filter((g) => g.key !== 'nodate' && g.key !== 'completed')
  const trailing = GROUP_ORDER.filter((g) => g.key === 'nodate' || g.key === 'completed')
  const order = reverse ? [...dated].reverse().concat(trailing) : [...dated, ...trailing]

  return order
    .map((group) => ({ ...group, tasks: buckets[group.key] }))
    .filter((group) => group.tasks.length > 0)
}
