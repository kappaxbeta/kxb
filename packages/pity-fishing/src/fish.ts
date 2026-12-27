import { interest, turnsRound } from './pity'
import type { Random } from './random'
import { DEPTH, type Sea } from './sea'
import { isJunk, KINDS, SPECIES, type Kind } from './species'

/**
 * Everything that swims and has not been caught yet.
 *
 * A fish minds its own business along one lane until the hook is close enough
 * and in front of it, and then goes for the hook. It does not have to catch
 * it: a sinking hook is faster than most of them, which is how you get past
 * the small ones to the deep.
 */
export interface Fish {
  id: number
  kind: Kind
  x: number
  y: number
  /** The depth it keeps to when nothing is going on. */
  lane: number
  dir: 1 | -1
  /** Grown differently, 0.85 to 1.2 of its kind's size. */
  scale: number
  /** Where it is in its swimming, for the bob and the tail. */
  phase: number
  /** On its way to the hook. */
  keen: boolean
  /** Seconds until it will look at a hook again. */
  wary: number
}

export interface Jelly {
  x: number
  y: number
  lane: number
  dir: 1 | -1
  phase: number
  /** Seconds until it can sting again. */
  spent: number
}

/** How close is a bite, and how far off a hook is interesting. */
const BITE = 5
const NOTICE = 30
const STING = 11
/** How far past the edge something goes before it is gone. */
const MARGIN = 36

const reach = (f: Fish) => SPECIES[f.kind].size * f.scale

/** Where its mouth is. Junk has no mouth; you hook it anywhere. */
export const mouthOf = (f: Fish) => ({ x: isJunk(f.kind) ? f.x : f.x + f.dir * reach(f) * 0.8, y: f.y })

function newFish(rng: Random, sea: Sea, kind: Kind, id: number, anywhere: boolean): Fish {
  const { band } = SPECIES[kind]
  const dir = rng() < 0.5 ? 1 : -1
  const lane = (band[0] + (band[1] - band[0]) * rng()) * DEPTH
  const still = kind === 'bust'
  // A bust is always out past the middle: it should take a cast to get to.
  const x = still
    ? sea.w * (0.45 + 0.45 * rng())
    : anywhere
      ? rng() * sea.w
      : dir > 0
        ? -MARGIN * 0.8
        : sea.w + MARGIN * 0.8
  return { id, kind, x, y: lane, lane, dir, scale: 0.85 + 0.35 * rng(), phase: rng() * 6.28, keen: false, wary: 0 }
}

/** How many of a kind there should be: a narrow sea holds fewer, but never none. */
const crowdOf = (kind: Kind, sea: Sea) => Math.max(1, Math.round(SPECIES[kind].crowd * Math.min(1.2, Math.sqrt(sea.w / 392))))

/** Top the sea up. `anywhere` at the start of a night; after that they swim in from the sides. */
export function stock(rng: Random, sea: Sea, fish: Fish[], night: number, nextId: () => number, anywhere: boolean) {
  for (const kind of KINDS) {
    // One bust a night. Statues do not swim back in.
    if (night < SPECIES[kind].from || (kind === 'bust' && !anywhere)) continue
    const missing = crowdOf(kind, sea) - fish.filter(f => f.kind === kind).length
    for (let i = 0; i < missing; i++) fish.push(newFish(rng, sea, kind, nextId(), anywhere))
  }
}

export function newJelly(rng: Random, sea: Sea): Jelly {
  const lane = (0.2 + 0.6 * rng()) * DEPTH
  return { x: rng() * sea.w, y: lane, lane, dir: rng() < 0.5 ? 1 : -1, phase: rng() * 6.28, spent: 0 }
}

/** The hook as a fish sees it: where it is, and how interesting (a hook that just changed its mind is more so). */
export interface Bait {
  x: number
  y: number
  allure: number
}

/** Move everybody. Returns who bit, if anybody did. */
export function swim(fish: Fish[], sea: Sea, bait: Bait | null, pity: number, night: number, dt: number): Fish | null {
  let biter: Fish | null = null
  for (const f of fish) {
    const { speed } = SPECIES[f.kind]
    f.phase += dt * (2 + speed * 0.12) * (f.keen ? 1.8 : 1)
    f.wary = Math.max(0, f.wary - dt)
    f.keen = false
    if (bait && f.wary === 0) {
      const m = mouthOf(f)
      const dx = bait.x - m.x
      const dy = bait.y - m.y
      const far = Math.hypot(dx, dy)
      if (far < BITE + (isJunk(f.kind) ? reach(f) * 0.7 : 0)) biter ??= f
      const ahead = dx * f.dir > -4
      const kind = !isJunk(f.kind) && far < (NOTICE + reach(f)) * bait.allure * interest(pity, night)
      if (kind && (ahead || turnsRound(pity, night))) {
        f.keen = true
        if (!ahead) f.dir = dx > 0 ? 1 : -1
        const pace = Math.max(26, speed * 1.5)
        f.x += (dx / (far || 1)) * pace * dt
        f.y += (dy / (far || 1)) * pace * dt
        continue
      }
    }
    f.x += f.dir * speed * dt
    const bob = f.kind === 'bust' ? 0 : Math.sin(f.phase * 0.5) * 3
    f.y += (f.lane + bob - f.y) * Math.min(1, dt * 1.6)
  }
  for (let i = fish.length - 1; i >= 0; i--) {
    if (fish[i].x < -MARGIN || fish[i].x > sea.w + MARGIN) fish.splice(i, 1)
  }
  return biter
}

/** Jellyfish go nowhere, slowly. Returns the one the line's fish just swam into. */
export function drift(jellies: Jelly[], sea: Sea, catchAt: { x: number; y: number } | null, dt: number): Jelly | null {
  let stung: Jelly | null = null
  for (const j of jellies) {
    j.phase += dt * 2.2
    j.spent = Math.max(0, j.spent - dt)
    j.x += j.dir * 5 * dt
    j.y = j.lane + Math.sin(j.phase * 0.5) * 9
    if (j.x < 10) j.dir = 1
    if (j.x > sea.w - 10) j.dir = -1
    if (catchAt && j.spent === 0 && Math.hypot(catchAt.x - j.x, catchAt.y - j.y) < STING) stung ??= j
  }
  return stung
}
