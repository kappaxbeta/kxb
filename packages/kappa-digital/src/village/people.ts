import { doorstep, HOUSES, neighbours } from './land'
import { allSeats, type Rest } from './rest'
import type { Solid } from './solids'
import type { Village, Who } from './state'
import { PACE, walk, type Body } from './walk'

/** The neighbours, going about it. None of this is saved: they are simply somewhere when you come back. */
export interface Person extends Body {
  who: Who
  goal: { x: number; z: number; rest?: Rest } | null
  rest: Rest | null
  /** Seconds until they think of something else. */
  wait: number
  moving: boolean
}

export function moveIn(village: Village): Person[] {
  return neighbours(village.me.kind).map((who, slot) => {
    const step = doorstep(HOUSES.find((house) => house.slot === slot)!)
    return { who, x: step.x, y: 0, z: step.z + slot * 0.3, face: 0, rise: 0, aloft: false, goal: null, rest: null, wait: 1 + slot, moving: false }
  })
}

/** Somewhere nice: the square, the streets, the pier, or a free seat somebody put out. */
function idea(village: Village, person: Person, taken: readonly Rest[], roll: () => number): Person['goal'] {
  const seats = allSeats(village, 'out').filter((seat) => seat.y < 1 && !taken.some((one) => one.on?.id === seat.on!.id && one.on.spot === seat.on!.spot))
  if (seats.length > 0 && roll() < 0.45) {
    const rest = seats[Math.floor(roll() * seats.length)]
    return { x: rest.x, z: rest.z, rest }
  }
  if (roll() < 0.6) return { x: person.x + (roll() - 0.5) * 9, z: person.z + (roll() - 0.5) * 9 }
  return { x: (roll() - 0.5) * 20, z: roll() < 0.5 ? -3.5 : 10.5 }
}

export function live(village: Village, people: Person[], solids: readonly Solid[], me: { x: number; z: number; rest: Rest | null; place: string }, dt: number, roll: () => number): void {
  for (const person of people) {
    person.moving = false
    // Somebody whose visitor is inside has gone in with them.
    if (me.place === `at:${person.who}`) continue
    person.wait -= dt
    if (person.rest) {
      const still = person.rest.on && village.things.some((one) => one.id === person.rest!.on!.id)
      if (person.wait > 0 && (still || !person.rest.on)) continue
      person.rest = null
      person.y = 0
      person.z += 0.9
    }
    const near = me.place === 'out' && Math.hypot(me.x - person.x, me.z - person.z) < 1.9
    if (near && !person.goal?.rest) {
      person.face = Math.atan2(me.x - person.x, me.z - person.z)
      person.goal = null
      person.wait = Math.max(person.wait, 0.8)
    }
    if (person.wait > 0) continue
    if (!person.goal) {
      person.goal = idea(village, person, [...people.flatMap((one) => one.rest ?? []), ...(me.rest ? [me.rest] : [])], roll)
      person.wait = 0
    }
    const { goal } = person
    if (!goal) continue
    const [dx, dz] = [goal.x - person.x, goal.z - person.z]
    const far = Math.hypot(dx, dz)
    if (far < (goal.rest ? 1.15 : 0.3)) {
      if (goal.rest && !(me.rest?.on?.id === goal.rest.on!.id)) {
        person.rest = goal.rest
        Object.assign(person, { x: goal.rest.x, y: goal.rest.y, z: goal.rest.z, face: goal.rest.face, wait: 14 + roll() * 20 })
      } else person.wait = 1.5 + roll() * 5
      person.goal = null
      continue
    }
    const before = { x: person.x, z: person.z }
    const pace = PACE * 0.42
    walk(village, 'out', solids, person, (dx / far) * pace, (dz / far) * pace, dt)
    person.moving = true
    // Into a wall: that was not such a good idea after all.
    if (Math.hypot(person.x - before.x, person.z - before.z) < pace * dt * 0.35) Object.assign(person, { goal: null, wait: 0.6 + roll() * 2, moving: false })
  }
}
