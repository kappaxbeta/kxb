import { BEASTS, type BeastKind } from './beasts'
import { CORNERS, DIRS, distances, indexOf, inside, plus, reach, same, SIZE, steps, type Spot } from './grid'
import { roll } from './random'
import { beastAt, isFree, wallAt, type Beast, type Plan, type Run } from './state'

/**
 * What a beast means to do next, decided at the end of its turn and shown to
 * you for the whole of yours. It then does exactly that, whatever you did in
 * the meantime. That is the game: nothing down here is ever a surprise.
 */
export function planFor(run: Run, beast: Beast): Plan {
  beast.beat += 1
  return MINDS[beast.kind](run, beast)
}

type Mind = (run: Run, beast: Beast) => Plan
const REST: Plan = { do: 'rest' }

const MINDS: Record<BeastKind, Mind> = {
  // Every other turn, whatever it does: the first one you learn to dance with.
  cube: (run, beast) => {
    if (beast.beat % 2 === 0) return REST
    return steps(beast, run.you) === 1 ? hit(run.you) : walk(run, beast)
  },

  // Never next to you in a way that you could do anything about.
  cursor: (run, beast) => {
    if (reach(beast, run.you) === 1 && steps(beast, run.you) === 2) return hit(run.you)
    return slip(run, beast)
  },

  dolphin: (run, beast) => {
    const dir = lineTo(run, beast, run.you)
    if (dir) return { do: 'strike', ...dash(run, beast, dir) }
    // Not on a line yet: goes wherever it would be on one, or a little closer.
    const next = DIRS.map((one) => plus(beast, one)).find((spot) => isFree(run, spot) && lineTo(run, spot, run.you))
    return next ? { do: 'step', to: next } : walk(run, beast)
  },

  popup: (run, beast) => {
    if (reach(beast, run.you) <= 2) return { do: 'fuse', tiles: around(run, beast), left: 2 }
    return walk(run, beast)
  },

  bust: (run, beast) => {
    if (beast.beat % 2 !== 0) return REST
    return { do: 'strike', tiles: ray(run, beast, towards(beast, run.you)) }
  },

  // A small repertoire, always in the same order, and in a worse mood below half.
  manager: (run, beast) => {
    const cross = beast.hp * 2 <= BEASTS.manager.hp
    switch (beast.beat % 5) {
      case 1:
        return { do: 'strike', tiles: DIRS.flatMap((dir) => ray(run, beast, dir)) }
      case 2:
        return walk(run, beast)
      case 3: {
        const tiles = [run.you, ...DIRS.map((dir) => plus(run.you, dir))].filter((spot) => !wallAt(run, spot))
        return { do: 'strike', tiles: tiles.map(({ x, y }) => ({ x, y })) }
      }
      case 4:
        return run.beasts.length < 3 ? { do: 'call', spots: callSpots(run, beast, cross ? 2 : 1) } : walk(run, beast)
      default:
        return cross ? { do: 'strike', tiles: CORNERS.flatMap((dir) => ray(run, beast, dir)) } : REST
    }
  },
}

const hit = ({ x, y }: Spot): Plan => ({ do: 'strike', tiles: [{ x, y }] })

function walk(run: Run, beast: Beast): Plan {
  const far = distances(run.you, (spot) => wallAt(run, spot))
  let best: Spot | null = null
  let bar = far[indexOf(beast)]
  for (const dir of DIRS) {
    const next = plus(beast, dir)
    if (!isFree(run, next) || far[indexOf(next)] >= bar) continue
    best = next
    bar = far[indexOf(next)]
  }
  return best ? { do: 'step', to: best } : REST
}

/** On the diagonal. One that is on the wrong colour of tile for you slides sideways once. */
function slip(run: Run, beast: Beast): Plan {
  const wrong = (beast.x + beast.y + run.you.x + run.you.y) % 2 !== 0
  let best: Spot | null = null
  let bar = Infinity
  for (const dir of wrong ? DIRS : CORNERS) {
    const next = plus(beast, dir)
    if (!isFree(run, next)) continue
    const far = reach(next, run.you) + (reach(next, run.you) === 0 ? 9 : 0) + roll(run) * 0.2
    if (far >= bar) continue
    best = next
    bar = far
  }
  return best ? { do: 'step', to: best } : REST
}

/** The way to somebody on the same row or column with no pillar between, if there is one. */
export function lineTo(run: Run, from: Spot, to: Spot): Spot | null {
  if ((from.x !== to.x && from.y !== to.y) || same(from, to)) return null
  const dir = { x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) }
  for (let spot = plus(from, dir); !same(spot, to); spot = plus(spot, dir)) if (wallAt(run, spot)) return null
  return dir
}

export function ray(run: Run, from: Spot, dir: Spot): Spot[] {
  const out: Spot[] = []
  for (let spot = plus(from, dir); !wallAt(run, spot); spot = plus(spot, dir)) out.push(spot)
  return out
}

function dash(run: Run, beast: Beast, dir: Spot): { tiles: Spot[]; dash: Spot } {
  const tiles = ray(run, beast, dir)
  return { tiles, dash: tiles[tiles.length - 1] }
}

const around = (run: Run, at: Spot): Spot[] => [...DIRS, ...CORNERS].map((dir) => plus(at, dir)).filter((spot) => !wallAt(run, spot))

const towards = (from: Spot, to: Spot): Spot => {
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) }
}

function callSpots(run: Run, beast: Beast, n: number): Spot[] {
  const free: Spot[] = []
  for (let x = 0; x < SIZE; x++) for (let y = 0; y < 3; y++) if (isFree(run, { x, y }) && steps({ x, y }, run.you) > 2 && !beastAt(run, { x, y }) && inside({ x, y })) free.push({ x, y })
  const out: Spot[] = []
  while (out.length < n && free.length > 0) out.push(...free.splice(Math.floor(roll(run) * free.length), 1))
  return out.filter((spot) => !same(spot, beast))
}
