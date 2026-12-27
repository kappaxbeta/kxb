import type { BlueprintSpec } from '@/domain/thingiverse/blueprint'

/**
 * A thing with its main piece taken off, or null when that was the only one.
 *
 * Every blueprint needs a main piece - it is what a thumbnail is drawn from and
 * what stands at the origin - so taking it off means promoting another. The
 * whole thing is then shifted so nothing moves relative to anything else.
 *
 * The main piece cannot be turned or lifted, so one that stands straight is
 * chosen when there is one.
 */
export function withoutRoot(spec: BlueprintSpec): BlueprintSpec | null {
  const parts = spec.parts ?? []
  const straight = parts.findIndex((part) => part.turn % 4 === 0)
  const at = Math.max(0, straight)
  const heir = parts[at]
  if (!heir) return null

  const shift = <T extends { x: number; z: number }>(point: T): T => ({
    ...point,
    x: tidy(point.x - heir.at.x),
    z: tidy(point.z - heir.at.z),
  })

  return {
    ...spec,
    model: heir.model,
    scale: heir.scale,
    // A part's sockets are in its own units and the main piece's are in cells.
    sockets: heir.sockets.map((socket) => ({
      ...socket,
      at: {
        x: tidy(socket.at.x * heir.scale),
        y: tidy(socket.at.y * heir.scale),
        z: tidy(socket.at.z * heir.scale),
      },
    })),
    parts: parts
      .filter((_, index) => index !== at)
      .map((part) => ({ ...part, at: shift(part.at) })),
    use: spec.use && {
      ...spec.use,
      // A seat on a socket is a nudge off it, and the socket has already moved.
      seats: spec.use.seats.map((seat) => (seat.socket ? seat : shift(seat))),
    },
    ...(spec.collider && {
      collider: spec.collider.map((box) => shift({ ...box, x: box.x ?? 0, z: box.z ?? 0 })),
    }),
    ...(spec.vehicle && {
      vehicle: {
        ...spec.vehicle,
        wheels: spec.vehicle.wheels.map((wheel) => ({ ...wheel, at: shift(wheel.at) })),
      },
    }),
  }
}

/** Without the floating-point dust a subtraction leaves in a number field. */
function tidy(value: number): number {
  return Math.round(value * 1000) / 1000
}
