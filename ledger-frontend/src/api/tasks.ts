import { api } from './client'
import type { Task, TaskFilters, TaskStats, TaskWrite } from './types'

export function listTasks(filters: TaskFilters): Promise<Task[]> {
  const params = new URLSearchParams()
  if (filters.status !== 'all') params.set('status', filters.status)
  if (filters.priority !== 'all') params.set('priority', filters.priority)
  if (filters.search.trim()) params.set('search', filters.search.trim())
  params.set('sortBy', filters.sortBy)
  params.set('sortDir', filters.sortDir)
  return api<Task[]>(`/tasks?${params.toString()}`)
}

/** `today` is the client's local calendar date, so the server counts overdue/due-today in the user's timezone. */
export function getStats(today: string): Promise<TaskStats> {
  return api<TaskStats>(`/tasks/stats?today=${today}`)
}

export function createTask(input: TaskWrite): Promise<Task> {
  return api<Task>('/tasks', { method: 'POST', body: input })
}

export function updateTask(id: string, input: TaskWrite): Promise<Task> {
  return api<Task>(`/tasks/${id}`, { method: 'PUT', body: input })
}

export function deleteTask(id: string): Promise<void> {
  return api<void>(`/tasks/${id}`, { method: 'DELETE' })
}

export function clearCompleted(): Promise<{ deleted: number }> {
  return api<{ deleted: number }>('/tasks/completed', { method: 'DELETE' })
}
