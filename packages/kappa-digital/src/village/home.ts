import { CLUB } from './club'
import { ROOM } from './land'
import type { Place, Village } from './state'

/**
 * The player's own house, from a tent to a palace. It is paid for a little at a
 * time, out of what the garden earns, and every stage is wider inside than the
 * last. `w` and `d` are half the room; `lot` is what stands outside.
 */
export interface Stage {
  name: string
  cost: number
  w: number
  d: number
  lot: { w: number; d: number; h: number }
}
export const STAGES: readonly Stage[] = [
  { name: 'Tent', cost: 0, w: 3.5, d: 3.5, lot: { w: 4, d: 3.6, h: 2.5 } },
  { name: 'House', cost: 400, w: 5.5, d: 4.5, lot: { w: 6, d: 5, h: 3.2 } },
  { name: 'House with an upstairs', cost: 1400, w: 7.5, d: 5.5, lot: { w: 6, d: 5, h: 5.2 } },
  { name: 'Palace', cost: 3600, w: 9.5, d: 6.5, lot: { w: 6, d: 5, h: 7.2 } },
]
export const WALLS = ['#ff9fd2', '#8fe8f5', '#c5a2ff', '#ffc59a', '#9ff0c8', '#fff3a8', '#ff8f9f', '#5b4bb5'] as const
export const ROOFTOPS = ['Pyramid', 'Dome', 'Steps', 'Ring'] as const
/** Where the plans are pinned up, on the other side of the door from the mailbox. */
export const BOARD = { x: -13, z: -5 } as const

export const stageOf = (village: Village): Stage => STAGES[village.home.stage]
export const nextStage = (village: Village): Stage | undefined => STAGES[village.home.stage + 1]

/** How big it is inside, and where the mat is. */
export function roomOf(village: Village, place: Place): { w: number; d: number; mat: number } {
  if (place === 'club') return CLUB
  if (place !== 'home') return ROOM
  const { w, d } = stageOf(village)
  return { w, d, mat: d - 0.5 }
}

/** Puts bits into the next stage, as far as they go. Says how many it took and whether that finished it. */
export function invest(village: Village, bits: number): { took: number; built: boolean } {
  const next = nextStage(village)
  if (!next) return { took: 0, built: false }
  const took = Math.max(0, Math.min(Math.floor(bits), village.bits, next.cost - village.home.paid))
  village.bits -= took
  village.home.paid += took
  if (village.home.paid < next.cost) return { took, built: false }
  village.home.stage += 1
  village.home.paid = 0
  return { took, built: true }
}
