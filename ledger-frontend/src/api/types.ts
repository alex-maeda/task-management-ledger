export type TaskStatus = 'pending' | 'inProgress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  /** Calendar date in yyyy-MM-dd, deliberately timezone-free. */
  dueDate: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface TaskWrite {
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
}

export interface TaskStats {
  open: number
  dueToday: number
  overdue: number
  done: number
}

export type SortField = 'createdAt' | 'dueDate' | 'priority' | 'title'
export type SortDir = 'asc' | 'desc'

export interface TaskFilters {
  status: TaskStatus | 'all'
  priority: TaskPriority | 'all'
  search: string
  sortBy: SortField
  sortDir: SortDir
}
