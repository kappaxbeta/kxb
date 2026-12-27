import { BOUNCE, GLIDE_TIME, GRAB, middleAt, standsAt, topAt, type Slab } from '../course'
import type { Run } from './state'

/** Half of him, near enough, for standing on edges. Generous: toes count. */
const TOES = 0.3
/** How thick a slab is to somebody who comes in too low. */
const THICK = 1.7

export const over = (slab: Slab, s: number, x: number, t: number) =>
  s >= slab.s0 && s <= slab.s1 && Math.abs(x - middleAt(slab, t)) <= slab.half + TOES

/** Back on his feet, and everything his wings had is his again. */
export function stand(run: Run, slab: Slab): void {
  const hard = run.vy < -15
  run.ground = slab
  run.wall = null
  run.y = topAt(slab, run.s)
  run.vy = 0
  run.flaps = 1
  run.glide = GLIDE_TIME
  run.gliding = false
  run.kick = 0
  // Whatever he ran into, he is standing on something again.
  run.stopped = false
  if (slab.touched === null) {
    slab.touched = run.t
    if (slab.kind === 'crumble') run.cues.push({ type: 'crumble' })
  }
  if (slab.kind === 'mushroom') {
    run.ground = null
    run.vy = BOUNCE
    run.aloft = 1
    run.ducking = 0
    run.cues.push({ type: 'bounce' })
  } else run.cues.push({ type: 'land', kind: slab.kind, hard })
}

/**
 * One step of falling, and whatever is there to be stood on.
 *
 * `was` is where his feet were before the step. Coming down through a top is
 * landing. Coming in under the edge by less than an arm is pulling yourself
 * up. Lower than that is a wall in the face.
 */
export function fall(run: Run, was: { s: number; x: number; y: number }): void {
  for (const slab of run.course.slabs) {
    if (slab.s0 > run.s) continue
    if (!standsAt(slab, run.t) || !over(slab, run.s, run.x, run.t)) continue
    const top = topAt(slab, run.s)
    if (run.vy <= 0 && was.y >= topAt(slab, was.s) - 0.06 && run.y <= top) return stand(run, slab)
    if (over(slab, was.s, was.x, run.t) || run.y >= top) continue
    if (run.y > top - GRAB && run.vy < 6) {
      stand(run, slab)
      run.cues.push({ type: 'grab' })
      return
    }
    if (was.s < slab.s0 && run.y > top - THICK) {
      run.stopped = true
      run.s = slab.s0 - 0.3
      run.vy = Math.min(run.vy, 0)
      run.cues.push({ type: 'bump', spilled: 0 })
      return
    }
  }
}

/** Is there something under him that he will be standing on within `soon` seconds? */
export function landsWithin(run: Run, soon: number): boolean {
  if (run.vy > 0) return false
  const s = run.s + run.speed * soon * 0.5
  const y = run.y + run.vy * soon - 16 * soon * soon
  return run.course.slabs.some((slab) => standsAt(slab, run.t) && over(slab, s, run.x, run.t) && run.y >= topAt(slab, s) - 0.1 && y <= topAt(slab, s))
}

/** Below this there is nothing left to land on. The widest gap is two walls long, so it looks further than that. */
export function bottomAt(run: Run): number {
  let low = Infinity
  for (const slab of run.course.slabs) if (slab.s1 > run.s - 30 && slab.s0 < run.s + 80) low = Math.min(low, slab.y, slab.y + slab.rise)
  return low - 6
}
