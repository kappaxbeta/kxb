import { at, FLOOR, PITCH, type Plan, type Spot } from './plan'
import { pick, shuffled, upTo, type Dice } from './random'
import { fieldTo } from './ways'

/** What is worth taking. Heavier is worth more and slower to walk with. */
export const LOOT = {
  tape: { name: 'the lost mixtape', worth: 1, pace: 2.3 },
  vase: { name: 'a chrome vase', worth: 1, pace: 2.2 },
  idol: { name: 'the golden dolphin', worth: 2, pace: 1.9 },
  crown: { name: 'the pixel crown', worth: 2, pace: 1.9 },
  bust: { name: 'a marble head', worth: 3, pace: 1.5 },
} as const
export type LootKind = keyof typeof LOOT
export type Piece = Spot & { id: number; kind: LootKind }

const NIGHTLY: readonly LootKind[] = ['tape', 'vase', 'idol', 'crown', 'bust']
export const PIECES = NIGHTLY.length + 1

/** Six pieces, each in a room of its own and never next door to the way out if that can be helped. */
export function layLoot(dice: Dice, plan: Plan): Piece[] {
  const { mat, rooms, entrance } = plan
  const home = fieldTo(plan, { x: mat.x + 1, y: mat.y })
  const far = (id: number): number => home[at(rooms[id].x, rooms[id].y)]
  const others = shuffled(dice, rooms.map((room) => room.id).filter((id) => id !== entrance)).sort((one, other) => far(other) - far(one))
  const chosen = shuffled(dice, others.slice(0, PIECES + 2)).slice(0, PIECES)
  const kinds = [...NIGHTLY, pick(dice, ['tape', 'vase'] as const)]
  return chosen.map((room, id) => {
    const { x, y } = rooms[room]
    const free: Spot[] = []
    for (let dy = 1; dy < PITCH - 2; dy += 1) {
      for (let dx = 1; dx < PITCH - 2; dx += 1) if (plan.tiles[at(x + dx, y + dy)] === FLOOR) free.push({ x: x + dx, y: y + dy })
    }
    return { id, kind: kinds[id], ...free[upTo(dice, free.length)] }
  })
}
