import { newFight, travel, wrestle } from './fight'
import { drift, mouthOf, stock, swim } from './fish'
import { DAY, quota, spareAfter } from './night'
import { jumpWait, SLIP_SORROW, SNAP_SORROW } from './pity'
import { castTo, DEPTH, TIP } from './sea'
import { SPECIES, type Kind } from './species'
import { fill, MAX_LURES, pityOf, type Game, type GameEvent, type Phase } from './state'

export { newGame, pityOf, refit, START_LURES, type Game, type GameEvent, type Leap, type Phase } from './state'

/**
 * The game, with no screen attached.
 *
 * `tick` takes the time that passed and whether the button is down, moves
 * everything, and returns what happened as events - a bite, a snapped line -
 * for whoever is listening to turn into sound and sparks. It never draws and
 * never reads the clock, so ./game.test.ts can fish for weeks in a loop.
 */

/** Each fish in a row is worth this much more, to a limit. */
const STREAK_STEP = 0.1
const STREAK_MAX = 10

const WIND = 0.95
export const FLIGHT = 0.55
const SINK = 72
const RAISE = -112
const LIVELY = 0.9
const ALLURE = 1.5
const LEAP = 0.75
const MENDING = 1.3
export const DUSK = 3
const STING_JOLT = 0.24
/** How long everybody leaves the hook alone after somebody was lost on it. */
const SCARED = 1.2
/** The longest step the rules take at once. */
const STEP = 1 / 60

/** What a landed fish is worth after this many in a row. */
export const worth = (kind: Kind, streak: number) =>
  Math.round((SPECIES[kind].points * (1 + STREAK_STEP * Math.min(streak, STREAK_MAX))) / 10) * 10

function reelIn(g: Game) {
  g.phase = 'ready'
  g.power = 0
  g.fight = null
  g.hook = { x: TIP.x, y: TIP.y, vy: 0, lively: 0 }
}

/** Something got away, one way or the other. */
function lose(g: Game, how: 'snap' | 'slip', out: GameEvent[]) {
  const { x, y } = g.hook
  const fight = g.fight!
  // It swims off, a little shaken, and does not come back for more at once.
  Object.assign(fight.fish, { x, y, wary: 6, keen: false })
  g.fish.push(fight.fish)
  for (const f of g.fish) f.wary = Math.max(f.wary, SCARED)
  g.fight = null
  g.streak = 0
  g.sorrow += how === 'snap' ? SNAP_SORROW : SLIP_SORROW
  if (how === 'slip') {
    // Still a hook on the line, so still fishing.
    g.phase = 'sinking'
    g.hook.vy = 0
    out.push({ type: 'slip', x, y, pity: pityOf(g) })
    return
  }
  g.lures--
  reelIn(g)
  g.phase = 'mending'
  g.timer = MENDING
  out.push({ type: 'snap', x, y, pity: pityOf(g), lures: g.lures })
}

function leap(g: Game, kind: Kind, x: number, scale: number, gift: boolean, out: GameEvent[]) {
  g.leaps.push({ kind, x, scale, t: 0, gift })
  out.push({ type: 'jump', kind, x })
}

function moveLeaps(g: Game, dt: number, out: GameEvent[]) {
  for (const l of g.leaps) {
    l.t += dt / LEAP
    if (l.t < 1) continue
    // A present is a present: it counts, but it is not one in a row.
    const points = worth(l.kind, l.gift ? 0 : g.streak)
    if (!l.gift) g.streak++
    const before = g.tonight
    g.tonight += points
    g.score += points
    g.bucket[l.kind] = (g.bucket[l.kind] ?? 0) + 1
    out.push({ type: 'landed', kind: l.kind, points, streak: g.streak, gift: l.gift, tonight: g.tonight })
    out.push({ type: 'score', score: g.score })
    if (before < quota(g.night) && g.tonight >= quota(g.night)) out.push({ type: 'enough', night: g.night })
  }
  g.leaps = g.leaps.filter(l => l.t < 1)
}

/** At the third step of pity, one of the easy ones jumps now and then. */
function presents(g: Game, dt: number, out: GameEvent[]) {
  if (g.jump === null) {
    g.jump = jumpWait(pityOf(g), g.night, g.rng())
    return
  }
  g.jump -= dt
  if (g.jump > 0) return
  g.jump = null
  const kind = (['tetra', 'tetra', 'angel', 'koi'] as const)[Math.floor(g.rng() * 4)]
  leap(g, kind, castTo(g.sea, 0.1 + 0.5 * g.rng()), 1, true, out)
}

function cast(g: Game, pressed: boolean, dt: number, out: GameEvent[]) {
  if (g.phase === 'ready') {
    // A press, not a button still down from reeling: letting go of the last fish is not the next cast.
    if (!pressed) return
    g.phase = 'winding'
    g.power = 0
    g.winding = 1
    out.push({ type: 'wind' })
    return
  }
  if (g.phase === 'winding') {
    if (g.held) {
      g.power += (g.winding * dt) / WIND
      if (g.power >= 1) g.winding = -1
      if (g.power <= 0) g.winding = 1
      g.power = Math.max(0, Math.min(1, g.power))
      return
    }
    g.phase = 'flying'
    g.timer = FLIGHT
    out.push({ type: 'cast', power: g.power })
    return
  }
  // In the air: a straight line across, and as much of an arc as looks like a throw.
  g.timer -= dt
  const t = Math.min(1, 1 - g.timer / FLIGHT)
  g.hook.x = TIP.x + (castTo(g.sea, g.power) - TIP.x) * t
  g.hook.y = TIP.y * (1 - t) - Math.sin(t * Math.PI) * (16 + 26 * g.power)
  if (t < 1) return
  g.phase = 'sinking'
  Object.assign(g.hook, { y: 0.5, vy: SINK, lively: 0 })
  out.push({ type: 'splash', x: g.hook.x, big: false })
}

/** The hook in the water: held it comes up, let go it sinks. */
function lower(g: Game, turned: boolean, dt: number, out: GameEvent[]) {
  const h = g.hook
  h.lively = turned ? LIVELY : Math.max(0, h.lively - dt)
  h.vy += ((g.held ? RAISE : SINK) - h.vy) * Math.min(1, dt * 7)
  h.y = Math.min(DEPTH - 6, h.y + h.vy * dt)
  if (h.y > 0) return
  reelIn(g)
  out.push({ type: 'up' })
}

function fightOn(g: Game, dt: number, out: GameEvent[]) {
  const fight = g.fight!
  const turn = wrestle(fight, g.held, g.night, pityOf(g), g.rng, dt)
  if (turn === 'snap' || turn === 'slip') return lose(g, turn, out)
  if (turn) out.push({ type: turn })

  const h = g.hook
  const dy = travel(fight, g.held) * dt
  // Up the line, which ends at the rod: the closer to the top, the closer to the pier.
  if (dy < 0) h.x += (TIP.x + 6 - h.x) * Math.min(1, -dy / Math.max(12, h.y))
  h.y = Math.min(DEPTH - 6, h.y + dy)
  Object.assign(fight.fish, { x: h.x, y: h.y })
  fight.fish.phase += dt * (fight.mood === 'run' ? 22 : 9)
  if (h.y > 2) return
  out.push({ type: 'splash', x: h.x, big: true })
  leap(g, fight.fish.kind, h.x, fight.fish.scale, false, out)
  reelIn(g)
}

/** The sun is down: count the bucket. */
function sunset(g: Game, out: GameEvent[]) {
  const missing = quota(g.night) - g.tonight
  reelIn(g)
  g.phase = 'dusk'
  g.timer = DUSK
  if (missing <= 0) {
    const spare = spareAfter(g.night) && g.lures < MAX_LURES
    if (spare) g.lures++
    out.push({ type: 'cleared', night: g.night, spare, lures: g.lures })
    g.night++
    g.tonight = 0
    return
  }
  g.lures--
  g.sorrow += SNAP_SORROW
  g.streak = 0
  g.done = g.lures <= 0
  out.push({ type: 'short', night: g.night, missing, pity: pityOf(g), lures: g.lures })
}

function newNight(g: Game, out: GameEvent[]) {
  g.phase = 'ready'
  g.day = DAY
  g.late = false
  fill(g)
  out.push({ type: 'night', night: g.night, quota: quota(g.night) })
}

function finish(g: Game, out: GameEvent[]) {
  g.phase = 'over'
  out.push({ type: 'over', score: g.score, night: g.night, pity: pityOf(g) })
}

/** The slow beat under everything. It hurries when the line does, and when the light goes. */
function beat(g: Game, dt: number, out: GameEvent[]) {
  g.beatWait -= dt
  if (g.beatWait > 0) return
  const dark = Math.max(0, 1 - g.day / 15)
  const urgency = Math.max(dark, g.fight ? Math.max(0, g.fight.tension - 0.3) : 0)
  g.beatWait = 0.62 - 0.2 * urgency
  out.push({ type: 'beat', beat: g.beats++, urgency })
}

function step(g: Game, dt: number, held: boolean, out: GameEvent[]) {
  const turned = held !== g.held
  const pressed = held && !g.held
  g.held = held
  const pity = pityOf(g)

  const wet = g.phase === 'sinking'
  const bait = wet ? { x: g.hook.x, y: g.hook.y, allure: g.hook.lively > 0 ? ALLURE : 1 } : null
  const biter = swim(g.fish, g.sea, bait, pity, g.night, dt)
  const stung = drift(g.jellies, g.sea, g.fight ? g.hook : null, dt)
  if (g.phase === 'over') return
  beat(g, dt, out)

  if (g.phase === 'mending' || g.phase === 'dusk') {
    g.timer -= dt
    moveLeaps(g, dt, out)
    if (g.timer > 0) return
    if (g.phase === 'dusk') return g.done ? finish(g, out) : newNight(g, out)
    if (g.lures <= 0) return finish(g, out)
    g.phase = 'ready'
    return
  }

  stock(g.rng, g.sea, g.fish, g.night, () => ++g.ids, false)
  moveLeaps(g, dt, out)
  presents(g, dt, out)

  if (g.phase === 'sinking') {
    if (biter) {
      g.fish = g.fish.filter(f => f !== biter)
      const m = mouthOf(biter)
      Object.assign(g.hook, { x: m.x, y: m.y, vy: 0 })
      g.fight = newFight(biter, g.rng)
      g.phase = 'fighting'
      out.push({ type: 'bite', kind: biter.kind, x: m.x, y: m.y })
    } else lower(g, turned, dt, out)
  } else if (g.phase === 'fighting') {
    if (stung) {
      stung.spent = 2.5
      // A jolt, never the end by itself: the line snaps because it was already tight or still held.
      g.fight!.tension = Math.min(0.97, g.fight!.tension + STING_JOLT)
      out.push({ type: 'sting', x: stung.x, y: stung.y })
    }
    fightOn(g, dt, out)
  } else cast(g, pressed, dt, out)

  g.day = Math.max(0, g.day - dt)
  if (g.day > 0) return
  if (g.phase === 'fighting' || g.leaps.length > 0) {
    if (g.phase === 'fighting' && !g.late) {
      g.late = true
      out.push({ type: 'late' })
    }
    return
  }
  // A line that snapped in the last light is still being mended; the bucket is counted after.
  if ((g.phase as Phase) !== 'mending') sunset(g, out)
}

export function tick(g: Game, dt: number, held: boolean): GameEvent[] {
  const out: GameEvent[] = []
  const steps = Math.max(1, Math.ceil(dt / STEP - 0.01))
  for (let i = 0; i < steps; i++) step(g, dt / steps, held, out)
  return out
}
