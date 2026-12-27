import { between, pick, type Random } from './random'
import { gap, mix, type Vec } from './vec'

/**
 * The outline: a closed line through the air, before anybody has bent it into
 * a looping.
 *
 * Three families, because one always looks like a dented circle. `ring` is that
 * dented circle; `eight` crosses itself once on a bridge; `knot` is a trefoil
 * and crosses itself three times. Each is wobbled by a few harmonics, then
 * scaled to a lap worth driving, then relaxed until no bend is tighter than a
 * car can take.
 */

export type Shape = 'ring' | 'eight' | 'knot'

/** Metres between points while relaxing: coarse, because smoothing spreads one point at a time. */
const COARSE = 9
/** The tightest bend, as a radius. Steering in ../race/drive is tuned to this one. */
export const TIGHTEST = 46

type Wave = { times: number; reach: number; phase: number }

const waves = (random: Random, from: number, to: number, reach: number): Wave[] =>
  Array.from({ length: to - from + 1 }, (_, index) => ({
    times: from + index,
    reach: (between(random, 0.35, 1) * reach) / Math.sqrt(from + index),
    phase: random() * Math.PI * 2,
  }))

const sum = (all: Wave[], t: number) => all.reduce((total, wave) => total + wave.reach * Math.cos(wave.times * t + wave.phase), 0)

export function drawOutline(random: Random): { shape: Shape; points: Vec[] } {
  const shape = pick<Shape>(random, ['ring', 'ring', 'eight', 'eight', 'knot'])
  const wobble = waves(random, 2, 6, shape === 'ring' ? 0.3 : 0.11)
  const hills = waves(random, 1, 4, 9)
  const squash = between(random, 0.7, 1)
  const turned = random() * Math.PI * 2
  // Which way round the mirror image goes, so knots and eights are not always the same hand.
  const hand = random() < 0.5 ? -1 : 1

  const at = (t: number): Vec => {
    const out = 1 + sum(wobble, t)
    let x: number
    let z: number
    let y = sum(hills, t)
    if (shape === 'ring') {
      x = Math.cos(t) * out
      z = Math.sin(t) * out * squash
    } else if (shape === 'eight') {
      x = Math.sin(t) * 1.25 * out
      z = Math.sin(2 * t) * 0.72 * out
      y = y * 0.5 + Math.cos(t) * 15
    } else {
      x = (Math.sin(t) + 2 * Math.sin(2 * t)) * 0.42 * out
      z = (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.42 * out
      y = y * 0.35 - Math.sin(3 * t) * 16
    }
    const c = Math.cos(turned)
    const s = Math.sin(turned)
    return [(x * c - z * s) * hand, y, x * s + z * c]
  }

  const rough = Array.from({ length: 720 }, (_, index) => at((index / 720) * Math.PI * 2))
  const flat = rough.reduce((total, p, index) => {
    const q = rough[(index + 1) % rough.length]
    return total + Math.hypot(q[0] - p[0], q[2] - p[2])
  }, 0)
  const bigger = between(random, 1450, 1950) / flat
  const points = evenly(rough.map(([x, y, z]): Vec => [x * bigger, y, z * bigger]), COARSE)
  return { shape, points: evenly(relax(points), 2) }
}

/** The same closed line with points a fixed distance apart (give or take, so that it closes). */
export function evenly(line: readonly Vec[], step: number): Vec[] {
  const reach = [0]
  for (let index = 0; index < line.length; index += 1) {
    reach.push(reach[index] + gap(line[index], line[(index + 1) % line.length]))
  }
  const total = reach[line.length]
  const count = Math.round(total / step)
  const out: Vec[] = []
  let at = 0
  for (let index = 0; index < count; index += 1) {
    const want = (index / count) * total
    while (reach[at + 1] < want) at += 1
    const span = reach[at + 1] - reach[at] || 1
    out.push(mix(line[at], line[(at + 1) % line.length], (want - reach[at]) / span))
  }
  return out
}

/** How hard the line turns at a point, seen from above: one over the radius. */
function turnAt(line: readonly Vec[], index: number): number {
  const n = line.length
  const a = line[(index - 1 + n) % n]
  const b = line[index]
  const c = line[(index + 1) % n]
  const from = Math.atan2(b[2] - a[2], b[0] - a[0])
  const to = Math.atan2(c[2] - b[2], c[0] - b[0])
  const turned = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return Math.abs(turned) / ((gap(a, b) + gap(b, c)) / 2 || 1)
}

/** Pulls in every bend that is too tight, and only those, until none is. */
function relax(line: Vec[]): Vec[] {
  let now = smooth(smooth(line))
  for (let round = 0; round < 500; round += 1) {
    const n = now.length
    const tight = now.map((_, index) => turnAt(now, index) > 0.86 / TIGHTEST)
    if (!tight.some(Boolean)) break
    now = now.map((p, index) => {
      const near = tight[index] || tight[(index + 1) % n] || tight[(index - 1 + n) % n]
      return near ? mix(p, mix(now[(index - 1 + n) % n], now[(index + 1) % n], 0.5), 0.6) : p
    })
  }
  return smooth(now)
}

export function smooth(line: readonly Vec[]): Vec[] {
  const n = line.length
  return line.map((p, index) => mix(p, mix(line[(index - 1 + n) % n], line[(index + 1) % n], 0.5), 0.5))
}
