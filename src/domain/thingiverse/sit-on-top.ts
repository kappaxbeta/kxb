import {
  type BlueprintPart,
  freshUse,
  MAX_SEAT_OFFSET,
  type Socket,
  seatAt,
  type UseSpec,
} from '@/domain/thingiverse/blueprint'

/**
 * Where the top of the thing is, straight down from a point above it, in the
 * thing's own frame - or null when nothing is under that point.
 *
 * A function rather than a number because only the viewport can answer it: the
 * packs ship no bounds, and the height of a couch *at the cushion* is not the
 * height of its bounding box, which is the backrest. The composer's stage
 * casts a ray; a test hands in a table.
 */
export type SurfaceAt = (x: number, z: number) => number | null

/**
 * "Sit on it": the composer's one-press answer for a couch, a bench, a crate.
 *
 * ---------------------------------------------------------------------------
 * Two things at once, because they only work together
 * ---------------------------------------------------------------------------
 * The built-in floor sit puts the hips at the body's origin and the legs out in
 * front - so it reads as sitting *on* something only when the origin is on the
 * top of it, and a seat on top reads as sitting only with a pose that bends.
 * Either half alone is a person standing on the furniture or a person sitting
 * in the middle of it. So the button sets the three moments to the pack's
 * floor sit and drops every seat onto whatever is under it.
 *
 * The clips are the pack's own names - see `@/domain/lounge/body-clips`. A
 * skin sits; an animal has no seat in its pack and stands on the cushion, which
 * is the same answer the studio's stills give.
 *
 * Per-seat clips are left alone: a seat that says something different (the
 * kart's driver at the wheel) said it on purpose, and this is a button for the
 * common case, where every seat inherits.
 *
 * A seat with nothing under it keeps its height rather than falling to the
 * floor: it is somebody's hand-placed number, and a press that silently moved
 * it somewhere unrelated would be worse than one that left it be.
 */
export function sitOnTop(
  spec: { use: UseSpec | null; parts?: readonly BlueprintPart[]; sockets?: readonly Socket[] },
  surfaceAt: SurfaceAt,
): UseSpec {
  const use = spec.use ?? freshUse()
  return {
    ...use,
    enter: 'sit-down',
    loop: 'sit',
    leave: 'sit-up',
    seats: use.seats.map((seat) => {
      // Measured where the seat actually is, socket and all, and then written
      // back as the seat's own nudge - so a seat on a socket stays on it.
      const at = seatAt(spec, seat)
      const top = surfaceAt(at.x, at.z)
      if (top === null) return seat
      const y = clamp(round2(seat.y + (top - at.y)), MAX_SEAT_OFFSET)
      return { ...seat, y }
    }),
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value))
}
