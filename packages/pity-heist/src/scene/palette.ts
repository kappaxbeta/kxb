import type { Job } from '../rules'

/** The colours, in one place, so that the pink on the hat is the pink on the card. */
export const INK = '#05031a'
export const AMBER = '#ffb03d'
export const HOT = '#ff2f6e'
export const GOLD = '#ffd84a'
export const SAFE = '#4dffb0'
export const JOB_COLOURS: Record<Job, string> = { eyes: '#27e8ff', keys: '#b18cff', hands: '#ff5fb0' }
/** What the walls of each room are lined with. */
export const NEONS = ['#ff2fa0', '#27e8ff', '#8b5cff', '#ff8a3d', '#4d7dff', '#c22bff'] as const
export const neonOf = (seed: number, room: number): string => NEONS[(seed + room * 5 + (room >> 2)) % NEONS.length]
