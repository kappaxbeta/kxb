import { growNight, startOf, DAWN, LOOT, type Night, type Walker } from '../night'
import { deal, MOST, type Job } from './roles'

/**
 * A heist, as one JSON value.
 *
 * What the building looks like is not in here, only its number: everybody grows
 * their own. What is here is all that changes, so whoever is running the night
 * can send it whole, and whoever takes over has everything there is to have.
 */
export type Thief = {
  id: string
  name: string
  jobs: Job[]
  x: number
  y: number
  fx: number
  fy: number
  /** How sure a guard is, 0 to 1. At 1 you are having a biscuit. */
  meter: number
  /** The guard walking them out, or -1. */
  held: number
  biscuits: number
  /** Worth of loot carried out. */
  hauled: number
  /** Times they have asked to put something down; the owner acts on a change. */
  drops: number
}

export type Guard = Walker & { mind: 'round' | 'escort' | 'back'; whom: string }
/** `by` carries it; `shy` just put it down, and does not pick it straight up again. */
export type Bag = { x: number; y: number; by: string; shy: string; out: boolean }
export type DoorState = { open: boolean; work: number; /** A guard came through, and will lock it when nobody is in the way. */ due: boolean }
export type Ending = 'away' | 'shutters' | 'alone'

export type Heist = {
  serial: number
  seed: number
  phase: 'lobby' | 'night' | 'done'
  clock: number
  /** Seconds until dawn. */
  left: number
  /** Seconds until the shutters are down, or -1 while it is quiet. */
  alarm: number
  alert: number
  bank: number
  /** Seconds everybody has stood on the mat with enough in the van. */
  leaving: number
  lonely: number
  biscuits: number
  ending: Ending | ''
  thieves: Thief[]
  guards: Guard[]
  bags: Bag[]
  doors: DoorState[]
}

export type Cue =
  | { type: 'began' }
  | { type: 'opened'; door: number }
  | { type: 'locked'; door: number }
  | { type: 'lifted' | 'dropped' | 'banked'; who: string; bag: number }
  | { type: 'spotted'; who: string }
  | { type: 'caught'; who: string; guard: number }
  | { type: 'freed'; who: string; guard: number }
  | { type: 'alarm'; why: 'dawn' | 'guards' }
  | { type: 'over' }

export function newHeist(seed: number): Heist {
  const heist: Heist = {
    serial: 0, seed, phase: 'lobby', clock: 0, left: DAWN, alarm: -1, alert: 0, bank: 0, leaving: 0, lonely: 0, biscuits: 0, ending: '',
    thieves: [], guards: [], bags: [], doors: [],
  }
  lay(heist, growNight(seed))
  return heist
}

function lay(heist: Heist, night: Night): void {
  heist.guards = night.rounds.map((round) => ({ ...startOf(round), mind: 'round', whom: '' }))
  heist.bags = night.loot.map(({ x, y }) => ({ x, y, by: '', shy: '', out: false }))
  heist.doors = night.plan.doors.map((door) => ({ open: !door.locked, work: 0, due: false }))
}

/** A new night, for whoever is there. */
export function begin(heist: Heist, seed: number, cues: Cue[]): void {
  const night = growNight(seed)
  Object.assign(heist, {
    serial: heist.serial + 1, seed, phase: 'night', clock: 0, left: DAWN, alarm: -1, alert: 0, bank: 0, leaving: 0, lonely: 0, biscuits: 0, ending: '',
  } satisfies Partial<Heist>)
  lay(heist, night)
  heist.thieves.forEach((thief, place) => {
    Object.assign(thief, { ...spawn(night, place), meter: 0, held: -1, biscuits: 0, hauled: 0 })
  })
  cues.push({ type: 'began' })
}

export function spawn({ plan }: Night, place: number): { x: number; y: number; fx: number; fy: number } {
  return { x: plan.mat.x + (place % plan.mat.wide), y: plan.mat.y, fx: 0, fy: -1 }
}

/** Somebody walks in, at any time. Nobody new once there are four. */
export function enter(heist: Heist, id: string, name: string): Thief | null {
  const known = heist.thieves.find((one) => one.id === id)
  if (known) {
    known.name = name
    return known
  }
  if (heist.thieves.length >= MOST) return null
  const thief: Thief = { id, name, jobs: [], ...spawn(growNight(heist.seed), heist.thieves.length), meter: 0, held: -1, biscuits: 0, hauled: 0, drops: 0 }
  heist.thieves.push(thief)
  redeal(heist)
  return thief
}

export function leave(heist: Heist, id: string): void {
  const thief = heist.thieves.find((one) => one.id === id)
  if (!thief) return
  putDown(heist, thief)
  if (thief.held >= 0) sendBack(heist.guards[thief.held])
  heist.thieves = heist.thieves.filter((one) => one !== thief)
  redeal(heist)
}

function redeal(heist: Heist): void {
  deal(heist.thieves)
  for (const thief of heist.thieves) if (!thief.jobs.includes('hands')) putDown(heist, thief)
}

export const carried = (heist: Heist, id: string): number => heist.bags.findIndex((bag) => bag.by === id && !bag.out)

export function putDown(heist: Heist, thief: Thief): number {
  const index = carried(heist, thief.id)
  if (index < 0) return -1
  Object.assign(heist.bags[index], { by: '', shy: thief.id, x: Math.round(thief.x), y: Math.round(thief.y) })
  return index
}

export function sendBack(guard: Guard): void {
  guard.mind = 'back'
  guard.whom = ''
}

export const RUN = 3.1
/** How fast somebody may go with what they have in their arms. */
export function paceOf(heist: Heist, id: string): number {
  const index = carried(heist, id)
  return index < 0 ? RUN : LOOT[growNight(heist.seed).loot[index].kind].pace
}

export const onMat = (night: Night, { x, y }: { x: number; y: number }): boolean => {
  const { mat } = night.plan
  return x > mat.x - 0.6 && x < mat.x + mat.wide - 0.4 && y > mat.y - 0.6 && y < mat.y + mat.high - 0.4
}
