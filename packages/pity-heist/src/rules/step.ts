import { growNight, LOOT, tileOf, type Night } from '../night'
import { ENOUGH, walkGuards, watch } from './guards'
import { carried, onMat, putDown, type Cue, type Ending, type Heist } from './heist'

/** Seconds at a lock. */
export const PICK = 2
export const SHUTTERS = 30
/** Seconds on the mat, all together, before the van goes. Long enough to change your minds. */
export const GO = 3
export const LONELY = 20
const REACH = 1.35
const GRAB = 0.75

/** One moment of the night, decided. Only whoever is running it calls this. */
export function step(heist: Heist, dt: number, cues: Cue[]): void {
  const night = growNight(heist.seed)
  // Behind the cover the guards are already at work. `begin` puts them back where they start.
  if (heist.phase === 'lobby') walkGuards(heist, night, dt)
  if (heist.phase !== 'night') return
  tickOn(heist, dt)
  walkGuards(heist, night, dt)
  watch(heist, night, dt, cues)
  doors(heist, night, dt, cues)
  hands(heist, night, cues)

  if (heist.alarm < 0 && (heist.left <= 0 || heist.alert >= ENOUGH)) {
    heist.alarm = SHUTTERS
    cues.push({ type: 'alarm', why: heist.left <= 0 ? 'dawn' : 'guards' })
  }
  const all = heist.thieves.length > 0 && heist.thieves.every((one) => one.held < 0 && onMat(night, one))
  // Once it is ringing, nobody needs asking whether they would like to go.
  heist.leaving = all && (heist.bank >= night.need || heist.alarm >= 0) ? heist.leaving + dt : 0
  heist.lonely = heist.thieves.length < 2 ? heist.lonely + dt : 0
  if (heist.leaving >= GO) finish(heist, 'away', cues)
  else if (heist.alarm === 0) finish(heist, 'shutters', cues)
  else if (heist.lonely >= LONELY) finish(heist, 'alone', cues)
}

/** The same moment, guessed: what a client that is not running the night does between two words from the one that is. */
export function guess(heist: Heist, dt: number): void {
  if (heist.phase === 'done') return
  if (heist.phase === 'night') tickOn(heist, dt)
  walkGuards(heist, growNight(heist.seed), dt)
}

function tickOn(heist: Heist, dt: number): void {
  heist.clock += dt
  heist.left = Math.max(0, heist.left - dt)
  if (heist.alarm >= 0) heist.alarm = Math.max(0, heist.alarm - dt)
}

function doors(heist: Heist, night: Night, dt: number, cues: Cue[]): void {
  const { plan } = night
  const passing = new Set(heist.guards.map((guard) => plan.doorAt[tileOf(guard)]))
  for (const door of plan.doors) {
    if (!door.locked) continue
    const state = heist.doors[door.id]
    const near = (one: { x: number; y: number }, far: number) => door.tiles.some((tile) => (tile.x - one.x) ** 2 + (tile.y - one.y) ** 2 < far * far)
    if (state.open) {
      if (passing.has(door.id)) state.due = true
      else if (state.due && !heist.thieves.some((one) => near(one, 1))) {
        Object.assign(state, { open: false, work: 0, due: false })
        cues.push({ type: 'locked', door: door.id })
      }
      continue
    }
    const working = heist.thieves.some((one) => one.held < 0 && one.jobs.includes('keys') && near(one, REACH))
    state.work = working ? state.work + dt : Math.max(0, state.work - dt * 2)
    if (state.work < PICK) continue
    Object.assign(state, { open: true, work: 0, due: false })
    cues.push({ type: 'opened', door: door.id })
  }
}

function hands(heist: Heist, night: Night, cues: Cue[]): void {
  for (const thief of heist.thieves) {
    if (thief.held >= 0 || !thief.jobs.includes('hands')) continue
    const has = carried(heist, thief.id)
    if (has >= 0) {
      const bag = heist.bags[has]
      bag.x = thief.x
      bag.y = thief.y
      if (!onMat(night, thief)) continue
      const { worth } = LOOT[night.loot[has].kind]
      Object.assign(bag, { by: '', out: true })
      heist.bank += worth
      thief.hauled += worth
      cues.push({ type: 'banked', who: thief.id, bag: has })
      continue
    }
    for (const [index, bag] of heist.bags.entries()) {
      if (bag.out || bag.by) continue
      const far = Math.sqrt((bag.x - thief.x) ** 2 + (bag.y - thief.y) ** 2)
      if (bag.shy === thief.id && far > 1.4) bag.shy = ''
      if (far > GRAB || bag.shy === thief.id) continue
      Object.assign(bag, { by: thief.id, shy: '' })
      cues.push({ type: 'lifted', who: thief.id, bag: index })
      break
    }
  }
}

/** Hands put it down where they stand. */
export function letGo(heist: Heist, id: string, cues: Cue[]): void {
  const thief = heist.thieves.find((one) => one.id === id)
  const bag = thief && thief.held < 0 ? putDown(heist, thief) : -1
  if (bag >= 0) cues.push({ type: 'dropped', who: id, bag })
}

function finish(heist: Heist, ending: Ending, cues: Cue[]): void {
  heist.phase = 'done'
  heist.ending = ending
  cues.push({ type: 'over' })
}

export const won = (heist: Heist): boolean => heist.phase === 'done' && heist.ending !== 'alone' && heist.bank >= growNight(heist.seed).need
