import { GLIDE_TIME, middleAt, standsAt, topAt, type Slab } from '../course'
import { CHARGE, chargesIn } from './aura'
import type { Run } from './state'

/** Solid, still, and long enough to come down on and look round. */
function good(slab: Slab, run: Run): boolean {
  return !slab.sway && !slab.extra && slab.kind !== 'crumble' && slab.kind !== 'mushroom' && standsAt(slab, run.t) && slab.s1 - slab.s0 > 4 && slab.s0 > run.s - 1
}

/** A fall: caught if there is a charge for it, and the end if there is not. */
export function catchFall(run: Run): void {
  if (chargesIn(run.aura) < 1) {
    run.phase = 'over'
    run.cues.push({ type: 'over', far: Math.max(0, Math.floor(run.s)), found: run.found })
    return
  }
  run.course.reach(run.s + 200)
  const to = run.course.slabs.find((slab) => good(slab, run))
  if (!to) return
  run.aura -= CHARGE
  const s = to.s0 + 1.2
  run.lift = { from: { s: run.s, x: run.x, y: run.y }, to, s, at: 0, long: Math.min(3, Math.max(1.3, (s - run.s) / (run.speed * 1.35))) }
  Object.assign(run, { ground: null, wall: null, gliding: false, stopped: false, dazed: 0, ducking: 0, vy: 0, vx: 0, early: 0 })
  // Nobody gets carried into a rock.
  for (const block of run.course.blocks) if (block.s0 > run.s && block.s0 < s + run.speed * 0.8) block.hit = true
  run.cues.push({ type: 'rescue', charges: chargesIn(run.aura) })
}

/** The ride: up in a curve, over whatever is in between, and down on the stone. */
export function ride(run: Run, dt: number): void {
  const lift = run.lift
  if (!lift) return
  lift.at = Math.min(1, lift.at + dt / lift.long)
  const { at, from, to } = lift
  const ease = at * at * (3 - 2 * at)
  const was = { x: run.x, y: run.y }
  run.s = from.s + (lift.s - from.s) * (0.35 * ease + 0.65 * at)
  run.x = from.x + (middleAt(to, run.t) - from.x) * ease
  const end = topAt(to, lift.s)
  const up = Math.max(from.y, end) + 4.5
  // Quickly out of the hole, slowly down to the stone.
  run.y = at < 0.4 ? from.y + (up - from.y) * Math.sin((at / 0.4) * (Math.PI / 2)) : up + (end - up) * (1 - Math.cos(((at - 0.4) / 0.6) * Math.PI)) * 0.5
  run.vx = (run.x - was.x) / dt
  run.vy = (run.y - was.y) / dt
  if (at < 1) return
  run.lift = null
  run.vx = 0
  run.vy = 0
  run.glide = GLIDE_TIME
  run.y = end + 0.02
  run.aloft = 0
}
