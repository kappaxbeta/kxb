import { PIECES, type Piece } from './loot'
import { at, FLOOR, HIGH, WIDE, type Plan, type Spot } from './plan'
import { startOf, stroll, PAUSE, type Round } from './rounds'
import { blocks, clear } from './sight'

/**
 * Can this night be done? Not "is there a way", but "is there a way past the
 * guards, without being seen once, before dawn".
 *
 * It floods the museum through time. On every beat it knows each tile a careful
 * thief could be standing on; a beat later they have stayed or moved one tile,
 * and wherever a guard is looking is struck out. When the flood touches a piece
 * that is how soon it can be had, and the same again, slower, takes it home.
 * One pair does all the work here, one piece after another, and every lock is
 * locked again each time. So whoever plays it has more room than this.
 */

/** Seconds a beat. Walking is a tile a beat; carrying is one every other beat. */
export const BEAT = 0.4
/** As far as a guard sees while nobody has been caught, and a bit to be sure. */
const REACH = 5.5
/** Beats standing at a lock. */
const LOCK = 5

type Watch = (beat: number) => Uint8Array

/** What is being looked at on each beat, worked out as it is asked for. */
function watching(plan: Plan, rounds: readonly Round[]): Watch {
  const walkers = rounds.map(startOf)
  const beats: Uint8Array[] = []
  const shut = (door: number) => plan.doors[door].locked
  const looks = new Map<number, number[]>()
  const look = (x: number, y: number, fx: number, fy: number): number[] => {
    const tx = Math.round(x)
    const ty = Math.round(y)
    const side = fx > 0.5 ? 0 : fx < -0.5 ? 1 : fy > 0 ? 2 : 3
    const key = at(tx, ty) * 4 + side
    const known = looks.get(key)
    if (known) return known
    const seen: number[] = []
    const [ax, ay] = [[1, 0], [-1, 0], [0, 1], [0, -1]][side]
    const far = Math.ceil(REACH)
    for (let dy = -far; dy <= far; dy += 1) {
      for (let dx = -far; dx <= far; dx += 1) {
        const long = dx * dx + dy * dy
        const ahead = dx * ax + dy * ay
        // Rounder and wider than the real cone, because the guard is somewhere within the beat.
        if (long > REACH * REACH || (long > 2 && (ahead <= 0 || ahead * ahead < 0.62 * long))) continue
        if (blocks(plan, tx + dx, ty + dy, shut) || !clear(plan, tx, ty, tx + dx, ty + dy, shut)) continue
        seen.push(at(tx + dx, ty + dy))
      }
    }
    looks.set(key, seen)
    return seen
  }
  return (beat) => {
    while (beats.length <= beat) {
      const lit = new Uint8Array(WIDE * HIGH)
      walkers.forEach((who, index) => {
        for (let part = 0; part < 4; part += 1) {
          stroll(who, rounds[index], BEAT / 4, PAUSE)
          if (part % 2 === 1) for (const tile of look(who.x, who.y, who.fx, who.fy)) lit[tile] = 1
        }
      })
      beats.push(lit)
    }
    return beats[beat]
  }
}

/** The first beat somebody can stand on any of `goals`, or -1. */
function flood(plan: Plan, watch: Watch, from: Spot, goals: ReadonlySet<number>, start: number, end: number, stride: number): { tile: number; beat: number } | null {
  let here = new Uint8Array(WIDE * HIGH)
  here[at(from.x, from.y)] = 1
  const picking = new Uint8Array(WIDE * HIGH)
  for (let beat = start; beat < end; beat += stride) {
    const seen: Uint8Array[] = []
    for (let part = 0; part < stride; part += 1) seen.push(watch(beat + part))
    const next = new Uint8Array(WIDE * HIGH)
    for (let tile = WIDE; tile < WIDE * (HIGH - 1); tile += 1) {
      if (plan.tiles[tile] !== FLOOR || seen.some((lit) => lit[tile] === 1)) {
        picking[tile] = 0
        continue
      }
      const near = here[tile] | here[tile - 1] | here[tile + 1] | here[tile - WIDE] | here[tile + WIDE]
      const door = plan.doorAt[tile]
      if (door >= 0 && plan.doors[door].locked && here[tile] === 0) {
        picking[tile] = near ? picking[tile] + stride : 0
        if (picking[tile] >= LOCK) next[tile] = 1
      } else next[tile] = near
      if (next[tile] === 1 && goals.has(tile)) return { tile, beat: beat + stride }
    }
    here = next
  }
  return null
}

/** How long, in seconds, one careful pair needs for `need` worth of loot; or null if they cannot. */
export function timeFor(plan: Plan, rounds: readonly Round[], loot: readonly Piece[], need: number, worth: (piece: Piece) => number, limit: number): number | null {
  const watch = watching(plan, rounds)
  const end = Math.floor(limit / BEAT)
  const { mat } = plan
  const home = { x: mat.x + 1, y: mat.y }
  const mats = new Set<number>()
  for (let y = 0; y < mat.high; y += 1) for (let x = 0; x < mat.wide; x += 1) mats.add(at(mat.x + x, mat.y + y))
  const left = new Map(loot.slice(0, PIECES).map((piece) => [at(piece.x, piece.y), piece]))
  let beat = 0
  let had = 0
  while (had < need) {
    const out = flood(plan, watch, home, new Set(left.keys()), beat, end, 1)
    if (!out) return null
    const piece = left.get(out.tile)!
    left.delete(out.tile)
    const back = flood(plan, watch, piece, mats, out.beat, end, 2)
    // Could be reached and not brought back in time: leave it, and see what else there is.
    if (!back) continue
    beat = back.beat
    had += worth(piece)
  }
  return beat * BEAT
}
