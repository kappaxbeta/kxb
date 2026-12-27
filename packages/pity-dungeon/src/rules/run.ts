import { beastTurn, newBeast } from './beast-turn'
import { lateGuest } from './late'
import type { BeastKind } from './beasts'
import { heal, hurtBeast } from './blows'
import { ghostTurn, seatGhosts } from './ghosts'
import { DIRS, plus, START } from './grid'
import { HABIT_BY } from './habits'
import type { Happening } from './happenings'
import { shuffled } from './random'
import { growRoom, LAST_ROOM } from './rooms'
import { beastAt, copyOf, has, wallAt, type Run, type Soul } from './state'
import { FOR_GHOSTS, THING_KINDS, THINGS, type Thing } from './things'

/** One try, from the door to however far it goes. `act` is the only way anything ever happens. */
export type Command =
  /** An index into DIRS. Into somebody is a hit. */
  | { do: 'go'; dir: number }
  | { do: 'wait' }
  | { do: 'take'; thing: Thing }
  | { do: 'give-up' }

const HEARTS = 3

export function begin(seed: number, souls: readonly Soul[] = [], no = 1): Run {
  const run: Run = {
    v: 1,
    dice: seed >>> 0,
    no,
    room: 0,
    turn: 0,
    here: 0,
    walls: [],
    you: { ...START, hp: HEARTS, max: HEARTS, wrap: false, fizzy: false },
    beasts: [],
    ghosts: [],
    things: [],
    knocked: 0,
    ids: 0,
    stage: { at: 'play' },
  }
  enter(run, souls, true)
  return run
}

function enter(run: Run, souls: readonly Soul[], fresh: boolean): void {
  const { walls, beasts } = growRoom(run, run.room)
  run.walls = walls
  Object.assign(run.you, { x: START.x, y: START.y, wrap: has(run, 'wrap'), fizzy: false })
  run.beasts = []
  run.ghosts = seatGhosts(run, souls, fresh)
  for (const { kind, at } of beasts) {
    const beast = newBeast(run, kind, at)
    if (has(run, 'mat')) beast.stun = 2
    run.beasts.push(beast)
  }
  run.here = 0
  run.stage = { at: 'play' }
}

/** Carries a command out on a copy. No happenings means it was refused and nothing changed. */
export function act(before: Run, command: Command): { run: Run; out: Happening[] } {
  const run = copyOf(before)
  const out: Happening[] = []
  const { stage } = run
  if (stage.at === 'offer' && command.do === 'take' && stage.things.includes(command.thing)) {
    take(run, command.thing, out)
    return { run, out }
  }
  if (stage.at !== 'play') return { run: before, out }
  if (command.do === 'give-up') {
    fall(run, 'self', out)
    return { run, out }
  }
  if (command.do !== 'go' && command.do !== 'wait') return { run: before, out }
  const again = command.do === 'go' ? go(run, command.dir, out) : wait(run, out)
  if (again === null) return { run: before, out: [] }
  run.turn += 1
  run.here += 1
  if (again && run.beasts.length > 0) return { run, out }

  if (run.beasts.length > 0) {
    out.push({ type: 'go', side: 'ghosts' })
    ghostTurn(run, out)
  }
  if (run.beasts.length > 0) {
    out.push({ type: 'go', side: 'beasts' })
    const culprit = beastTurn(run, out)
    if (run.you.hp <= 0 && culprit) {
      fall(run, culprit.kind, out)
      return { run, out }
    }
  }
  if (run.beasts.length === 0) clear(run, out)
  else lateGuest(run, out)
  return { run, out }
}

/** Your step. Null is a wall; true is another go. */
function go(run: Run, dir: number, out: Happening[]): boolean | null {
  const way = DIRS[dir]
  if (!way) return null
  const { you } = run
  const to = plus(you, way)
  const beast = beastAt(run, to)
  if (!beast) {
    if (wallAt(run, to)) return null
    you.x = to.x
    you.y = to.y
    out.push({ type: 'step', who: 0, to })
    return false
  }
  const before = run.beasts.length
  const n = 1 + (has(run, 'tape') ? 1 : 0) + (you.fizzy ? 2 : 0)
  const behind = has(run, 'straw') ? beastAt(run, plus(to, way)) : undefined
  you.fizzy = false
  out.push({ type: 'bump', who: 0, to })
  hurtBeast(run, beast, n, out)
  if (behind) hurtBeast(run, behind, n, out)
  return has(run, 'skates') && run.beasts.length < before
}

function wait(run: Run, out: Happening[]): boolean {
  if (has(run, 'cola')) run.you.fizzy = true
  out.push({ type: 'wait' })
  return false
}

function clear(run: Run, out: Happening[]): void {
  if (run.room >= LAST_ROOM) {
    run.stage = { at: 'out' }
    out.push({ type: 'out' })
    return
  }
  run.stage = { at: 'offer', things: offer(run) }
  out.push({ type: 'clear' })
}

/** Two things you could use: soup always, if you are in a state to need it. */
function offer(run: Run): Thing[] {
  const held = (thing: Thing) => run.things.filter((one) => one === thing).length
  const can = shuffled(run, THING_KINDS).filter((thing) => thing !== 'soup' && held(thing) < THINGS[thing].most && (run.ghosts.length > 0 || !FOR_GHOSTS.includes(thing)))
  return run.you.hp < run.you.max ? ['soup', can[0]] : can.slice(0, 2)
}

function take(run: Run, thing: Thing, out: Happening[]): void {
  out.push({ type: 'took', thing })
  if (thing === 'soup') heal(run, 2, out)
  else run.things.push(thing)
  if (thing === 'soda') {
    run.you.max += 1
    heal(run, 1, out)
  }
  run.room += 1
  enter(run, soulsOf(run), false)
  out.push({ type: 'room' })
}

function fall(run: Run, by: BeastKind | 'self', out: Happening[]): void {
  run.stage = { at: 'dead', by, soul: { no: run.no, habit: HABIT_BY[by], room: run.room } }
  out.push({ type: 'dead', by })
}

export const soulsOf = (run: Run): Soul[] => run.ghosts.map(({ no, habit, room }) => ({ no, habit, room }))
