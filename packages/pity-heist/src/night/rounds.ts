import { ACROSS, at, DOWN, PITCH, type Plan, type Spot } from './plan'
import { shuffled, upTo, type Dice } from './random'
import { walk } from './ways'

/**
 * The guards' rounds. Each is a loop of tiles, walked for ever, with places to
 * stop and look. Nobody's round goes through the hall, so there is always one
 * room to breathe in.
 */
export type Round = { path: Spot[]; stops: boolean[] }

export const GUARDS = 4
/** Tiles a second on the round. A thief with nothing in their hands is twice as fast. */
export const STROLL = 1.5
export const PAUSE = 1.8

export function drawRounds(dice: Dice, plan: Plan): Round[] {
  const next = (room: number): number[] =>
    plan.doors.flatMap(({ rooms: [one, other] }) => (one === room ? [other] : other === room ? [one] : [])).filter((id) => id !== plan.entrance)
  const outOfTheHall = (tile: number): boolean => {
    const hall = plan.rooms[plan.entrance]
    const x = tile % (ACROSS * PITCH + 1)
    const y = Math.floor(tile / (ACROSS * PITCH + 1))
    return x >= hall.x && x < hall.x + PITCH - 1 && y >= hall.y && y < hall.y + PITCH - 1
  }
  const starts = shuffled(dice, plan.rooms.map((room) => room.id).filter((id) => id !== plan.entrance))
  const rounds: Round[] = []
  const walked = new Set<number>()
  for (const start of [...starts, ...starts]) {
    if (rounds.length === GUARDS) break
    // Somewhere nobody goes yet, while there is such a place.
    if (walked.has(start) && walked.size < ACROSS * DOWN - 1) continue
    const beat = [start]
    const long = 2 + upTo(dice, 2)
    while (beat.length < long) {
      const on = shuffled(dice, next(beat[beat.length - 1]).filter((id) => !beat.includes(id)))
      if (on.length === 0) break
      beat.push(on[0])
    }
    const spots = [...beat, ...beat.slice(1, -1).reverse()].flatMap((id) => corners(dice, plan, id, beat.length === 1 ? 4 : 2))
    const round: Round = { path: [], stops: [] }
    for (let index = 0; index < spots.length; index += 1) {
      const leg = walk(plan, spots[index], spots[(index + 1) % spots.length], outOfTheHall)
      if (!leg) break
      leg.forEach((tile, step) => {
        round.path.push(tile)
        round.stops.push(step === leg.length - 1)
      })
    }
    if (round.path.length < 12) continue
    for (const id of beat) walked.add(id)
    rounds.push(round)
  }
  return rounds
}

/** Some of a room's four corners, a tile in from the walls, in the order you would walk them. */
function corners(dice: Dice, plan: Plan, id: number, many: number): Spot[] {
  const { x, y } = plan.rooms[id]
  const far = PITCH - 3
  const all = [{ x: x + 1, y: y + 1 }, { x: x + far, y: y + 1 }, { x: x + far, y: y + far }, { x: x + 1, y: y + far }]
  const from = upTo(dice, 4)
  return Array.from({ length: many }, (_, step) => all[(from + step * (many === 2 ? 2 : 1)) % 4])
}

export type Walker = { x: number; y: number; fx: number; fy: number; step: number; wait: number }

export const startOf = ({ path }: Round): Walker => {
  const [first, second] = path
  return { x: first.x, y: first.y, fx: second.x - first.x, fy: second.y - first.y, step: 1, wait: 0 }
}

/** One moment of a round. The game and the check that a night can be done both walk guards with this. */
export function stroll(who: Walker, { path, stops }: Round, dt: number, pause: number, pace = STROLL): void {
  if (who.wait > 0) {
    who.wait -= dt
    return
  }
  const goal = path[who.step % path.length]
  if (!approach(who, goal, pace * dt)) return
  if (stops[who.step % path.length]) who.wait = pause
  who.step = (who.step + 1) % path.length
}

/** Towards a spot, and whether it is reached. Looks where it goes. */
export function approach(who: { x: number; y: number; fx: number; fy: number }, goal: Spot, stride: number): boolean {
  const dx = goal.x - who.x
  const dy = goal.y - who.y
  const far = Math.sqrt(dx * dx + dy * dy)
  if (far > 0.001) {
    who.fx = dx / far
    who.fy = dy / far
  }
  if (far <= stride) {
    who.x = goal.x
    who.y = goal.y
    return true
  }
  who.x += (dx / far) * stride
  who.y += (dy / far) * stride
  return false
}

export const tileOf = (who: Spot): number => at(Math.round(who.x), Math.round(who.y))
