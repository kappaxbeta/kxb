/** Goals and the door: the marks a world is played around, and where people arrive. */

import { z } from 'zod'

/**
 * The four marks, the web's `GOAL_KINDS`: two teams' goals for football, and a
 * start and a finish line for a race. Tapping a mark's kind on the web steps it
 * to the next one in this order, and the phone does the same.
 */
export const GOAL_KINDS = ['red', 'blue', 'start', 'finish'] as const
export type GoalKind = (typeof GOAL_KINDS)[number]

/**
 * One mark: the cell its centre stands on, its size in cells, and which of the
 * four quarter turns it faces (0-3). The same shape the web's `Goal` has.
 */
export interface WorldGoal {
  id: string
  kind: GoalKind
  x: number
  y: number
  z: number
  width: number
  height: number
  facing: number
}

/** The web's bounds: 1 to 24 cells either way, at most 8 marks in a world. */
export const MIN_GOAL_SIZE = 1
export const MAX_GOAL_SIZE = 24
export const MAX_GOALS_PER_WORLD = 8
/** What a new mark is sized at: a goal mouth, or the wider line a race wants. */
export const DEFAULT_GOAL_SIZE = { width: 5, height: 4 }
export const DEFAULT_LINE_SIZE = { width: 9, height: 4 }

const size = z.number().int().min(MIN_GOAL_SIZE).max(MAX_GOAL_SIZE)

export const newGoalSchema = z.object({
  kind: z.enum(GOAL_KINDS),
  x: z.number().int(),
  y: z.number().int().min(0),
  z: z.number().int(),
  width: size,
  height: size,
  facing: z.number().int().min(0).max(3),
})

export type NewGoal = z.infer<typeof newGoalSchema>

/** One change to one mark - its kind, its size, or a quarter turn. */
export const goalChangeSchema = z.union([
  z.object({ kind: z.enum(GOAL_KINDS) }),
  z.object({ width: size, height: size }),
  z.object({ facing: z.number().int().min(0).max(3) }),
])

export type GoalChange = z.infer<typeof goalChangeSchema>

/** Where people come in: a whole cell, and the surface height it was set on. */
export const arrivalSchema = z.object({
  x: z.number().int(),
  z: z.number().int(),
  y: z.number().int().optional(),
})

export type Arrival = z.infer<typeof arrivalSchema>
