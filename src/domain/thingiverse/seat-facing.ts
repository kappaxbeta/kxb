import { type BlueprintPart, type Socket, socketsOf } from '@/domain/thingiverse/blueprint'

/**
 * Which way somebody in a seat faces, in quarter turns of the thing's frame.
 *
 * ---------------------------------------------------------------------------
 * Why a seat needs a facing at all
 * ---------------------------------------------------------------------------
 * A seat was a place and nothing else. The body pinned to it kept whatever
 * heading it walked up with - and you walk up to a couch *facing the couch*,
 * so pressing E sat everybody down with their face in the backrest, the sit
 * clip folding them backwards into the cushions from the wrong side. A chair
 * sit only reads when the hips go back over the seat and the knees point out
 * of it, which is a direction.
 *
 * ---------------------------------------------------------------------------
 * Where the direction comes from
 * ---------------------------------------------------------------------------
 * Not a new field. Every blueprint already says which way its pieces face -
 * the root faces the thing's way, every part has a `turn`, every socket has
 * one - and every seating model in the packs is modelled facing +z, the front
 * a model is drawn facing. So a seat faces the way the piece it is on faces:
 *
 *   - a seat that names a socket faces that socket's way, since that is what
 *     a socket turn is for;
 *   - otherwise it faces the way the nearest piece faces - the part whose
 *     origin is closest across the floor, or the root at the origin. That is
 *     the couch either side of prod's chilllounge lamp, both of them parts,
 *     one turned to face the other.
 *
 * A seat on a single-model thing - a bench, a chair - faces the thing's own
 * way, which is the right answer without anybody choosing it.
 */
export function seatFacing(
  spec: { parts?: readonly BlueprintPart[]; sockets?: readonly Socket[] },
  seat: { x: number; z: number; socket?: string },
): number {
  if (seat.socket) {
    const found = socketsOf(spec).find((one) => one.name === seat.socket)
    if (found) return quarter(found.turn)
  }

  let turn = 0
  let best = Math.hypot(seat.x, seat.z)
  for (const part of spec.parts ?? []) {
    const distance = Math.hypot(seat.x - part.at.x, seat.z - part.at.z)
    if (distance < best) {
      best = distance
      turn = part.turn
    }
  }
  return quarter(turn)
}

/**
 * The heading of somebody in seat `index` of a placed thing, as a unit vector
 * across the floor - the shape the room's `headingRef` holds.
 *
 * The thing's own facing plus the seat's, turned the way a model is drawn
 * turned (`rotation.y = turns * PI / 2`, front along +z), so the body faces
 * out of the cushion it is drawn on.
 */
export function seatHeading(
  thing: { facing: number },
  spec: { parts?: readonly BlueprintPart[]; sockets?: readonly Socket[] },
  seat: { x: number; z: number; socket?: string },
): { x: number; z: number } {
  const angle = ((thing.facing + seatFacing(spec, seat)) * Math.PI) / 2
  // Rounded, because a quarter turn is exact and `Math.cos(Math.PI / 2)` is not:
  // a heading of 6e-17 along x is a body that is not quite facing anywhere.
  return { x: round(Math.sin(angle)), z: round(Math.cos(angle)) }
}

function quarter(turn: number): number {
  return ((Math.round(turn) % 4) + 4) % 4
}

function round(value: number): number {
  return Math.round(value * 1e9) / 1e9 || 0
}
