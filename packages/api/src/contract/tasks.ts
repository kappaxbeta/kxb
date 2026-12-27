/** The space's tasks: the list, and adding to or changing it. */

import { z } from 'zod'

export interface TaskSummary {
  id: string
  title: string
  completed: boolean
  createdAt: string
  updatedAt: string
}

export interface TasksResponse {
  tasks: TaskSummary[]
}

export const MAX_TASK_TITLE = 200

export const newTaskSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TASK_TITLE),
})

/**
 * Changing one. Both fields optional and at least one required, because
 * renaming and ticking are the same row and the phone does one at a time.
 */
export const editTaskSchema = z

  .object({
    title: z.string().trim().min(1).max(MAX_TASK_TITLE).optional(),
    completed: z.boolean().optional(),
  })
  .refine((body) => body.title !== undefined || body.completed !== undefined, {
    message: 'Nothing to change',
  })
export type NewTask = z.infer<typeof newTaskSchema>

export type EditTask = z.infer<typeof editTaskSchema>
