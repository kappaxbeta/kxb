/** The space's tasks: the list, and changing it. */

import type { EditTask, NewTask, TasksResponse } from '../contract'
import type { Request } from './core'

export interface TasksApi {
  tasks(slug: string): Promise<TasksResponse>
  addTask(slug: string, task: NewTask): Promise<{ id: string }>
  editTask(slug: string, id: string, change: EditTask): Promise<void>
  dropTask(slug: string, id: string): Promise<void>
}

export function tasksApi(request: Request): TasksApi {
  return {
    tasks: (slug) => request<TasksResponse>(`/spaces/${encodeURIComponent(slug)}/tasks`),
    addTask: (slug, task) =>
      request<{ id: string }>(`/spaces/${encodeURIComponent(slug)}/tasks`, {
        method: 'POST',
        body: task,
      }),
    editTask: (slug, id, change) =>
      request<void>(`/spaces/${encodeURIComponent(slug)}/tasks/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: change,
      }),
    dropTask: (slug, id) =>
      request<void>(`/spaces/${encodeURIComponent(slug)}/tasks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
  }
}
