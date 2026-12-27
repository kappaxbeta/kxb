import { approach, at, downhill, fieldTo, PAUSE, sees, STROLL, stroll, type Field, type Night } from '../night'
import { onMat, putDown, sendBack, type Cue, type Guard, type Heist, type Thief } from './heist'

/**
 * The guards, who are only doing their job and wish it were otherwise.
 *
 * They walk their round. If somebody is in the light they stop and look harder;
 * if that lasts, they walk them to the door with a biscuit, say sorry, and go
 * back to where they were. Each time, all of them pay a little more attention.
 */

/** Alertness at which one of them finally rings somebody. */
export const ENOUGH = 5
const ESCORT = 3.8
const HURRY = 2.4

export const reachOf = (alert: number): number => 5 + alert * 0.45
/** Seconds in the light, at arm's length of the far end, before they are sure. */
export const patienceOf = (alert: number): number => 1.25 - alert * 0.13
export const pauseOf = (alert: number): number => Math.max(0.5, PAUSE - alert * 0.28)
const paceOf = (alert: number): number => STROLL * (1 + alert * 0.05)

const homes = new WeakMap<Night, Map<number, Field>>()
function field(night: Night, x: number, y: number): Field {
  let known = homes.get(night)
  if (!known) homes.set(night, (known = new Map()))
  const key = at(x, y)
  let found = known.get(key)
  if (!found) known.set(key, (found = fieldTo(night.plan, { x, y })))
  return found
}

function towards(guard: Guard, night: Night, x: number, y: number, stride: number): boolean {
  const here = { x: Math.round(guard.x), y: Math.round(guard.y) }
  if (here.x === x && here.y === y) return approach(guard, { x, y }, stride)
  approach(guard, downhill(field(night, x, y), here, { x: Math.round(guard.fx), y: Math.round(guard.fy) }), stride)
  return false
}

/** Where everybody's feet go. Decides nothing, so a client that is not running the night can do it too. */
export function walkGuards(heist: Heist, night: Night, dt: number): void {
  heist.guards.forEach((guard, index) => {
    const round = night.rounds[index]
    if (guard.mind === 'round') return stroll(guard, round, dt, pauseOf(heist.alert), paceOf(heist.alert))
    if (guard.mind === 'back') {
      const goal = round.path[guard.step % round.path.length]
      if (towards(guard, night, goal.x, goal.y, HURRY * dt)) guard.mind = 'round'
      return
    }
    const { mat } = night.plan
    towards(guard, night, mat.x + 1, mat.y, ESCORT * dt)
    const guest = heist.thieves.find((one) => one.id === guard.whom)
    if (!guest) return
    // Half a step behind, looking at the floor.
    guest.x = guard.x - guard.fx * 0.8
    guest.y = guard.y - guard.fy * 0.8
    guest.fx = guard.fx
    guest.fy = guard.fy
  })
}

export function watch(heist: Heist, night: Night, dt: number, cues: Cue[]): void {
  const shut = (door: number) => !heist.doors[door].open
  const reach = reachOf(heist.alert)
  for (const thief of heist.thieves) {
    if (thief.held >= 0) continue
    // The mat is outside, near enough. Nobody is walked to the door from the door.
    if (onMat(night, thief)) {
      thief.meter = 0
      continue
    }
    let worst = 0
    let by = -1
    heist.guards.forEach((guard, index) => {
      // On the way back from the door they are too embarrassed to look up.
      if (guard.mind !== 'round' || !sees(night.plan, guard, reach, thief.x, thief.y, shut)) return
      const far = Math.sqrt((guard.x - thief.x) ** 2 + (guard.y - thief.y) ** 2)
      const sure = 1 + (1 - far / reach) * 1.4
      if (sure > worst) {
        worst = sure
        by = index
      }
    })
    if (by < 0) {
      thief.meter = Math.max(0, thief.meter - dt * 0.55)
      continue
    }
    const guard = heist.guards[by]
    // "Hello?" They stand still and look right at it.
    guard.wait = Math.max(guard.wait, 0.5)
    const far = Math.max(0.01, Math.sqrt((guard.x - thief.x) ** 2 + (guard.y - thief.y) ** 2))
    guard.fx = (thief.x - guard.x) / far
    guard.fy = (thief.y - guard.y) / far
    if (thief.meter === 0) cues.push({ type: 'spotted', who: thief.id })
    thief.meter = Math.min(1, thief.meter + (dt * worst) / patienceOf(heist.alert))
    if (thief.meter >= 1) apprehend(heist, thief, by, cues)
  }
  heist.guards.forEach((guard, index) => {
    if (guard.mind !== 'escort') return
    const guest = heist.thieves.find((one) => one.id === guard.whom)
    if (!guest) return sendBack(guard)
    if (!onMat(night, guard)) return
    Object.assign(guest, { held: -1, meter: 0, x: guard.x, y: guard.y, fx: 0, fy: -1 })
    guest.biscuits += 1
    heist.biscuits += 1
    sendBack(guard)
    cues.push({ type: 'freed', who: guest.id, guard: index })
  })
}

function apprehend(heist: Heist, thief: Thief, by: number, cues: Cue[]): void {
  const bag = putDown(heist, thief)
  if (bag >= 0) cues.push({ type: 'dropped', who: thief.id, bag })
  thief.held = by
  Object.assign(heist.guards[by], { mind: 'escort', whom: thief.id, wait: 0 } satisfies Partial<Guard>)
  heist.alert = Math.min(ENOUGH, heist.alert + 1)
  cues.push({ type: 'caught', who: thief.id, guard: by })
}
