import { isDown } from '@/app/world/lounge/_sim/combat'

/** What a bolt takes, how often one may be thrown, and how far it finds anybody. */
export const LIGHTNING_DAMAGE = 25
export const LIGHTNING_EVERY = 3000
export const LIGHTNING_REACH = 25

interface Body {
  current: { x: number; y: number; z: number }
  health: number
}

/**
 * The nearest body a bolt may strike, or null.
 *
 * `hostile` is the same question a dash asks: absent in a room with no sides,
 * where everybody is fair game, and false for a team-mate in a match.
 */
export function nearestFoe(
  from: { x: number; y: number; z: number },
  bodies: ReadonlyMap<string, Body> | null | undefined,
  hostile?: (id: string) => boolean,
): { id: string; at: { x: number; y: number; z: number } } | null {
  let best: { id: string; at: Body['current'] } | null = null
  let nearest = LIGHTNING_REACH

  for (const [id, body] of bodies ?? []) {
    if (isDown(body.health) || (hostile && !hostile(id))) continue
    const at = body.current
    const away = Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z)
    if (away > nearest) continue
    nearest = away
    best = { id, at }
  }
  return best && { id: best.id, at: { x: best.at.x, y: best.at.y, z: best.at.z } }
}
