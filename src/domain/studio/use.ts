import { asAvatarClip } from '@/domain/lounge/avatars'
import { seatAt, seatClip, type BlueprintSpec } from '@/domain/thingiverse/blueprint'
import { isSeatClip, seatedAt, type StudioClip } from '@/domain/studio/seat'
import { seatFacing } from '@/domain/thingiverse/seat-facing'

/**
 * Somebody in a shot, using a thing off the shelf.
 *
 * A blueprint prop could already *act* - spin, bob, play its clip - and the
 * `triggered` box let the author say "shoot it as though somebody had touched
 * it" for the whole shot. What it could not do was be used by anybody in the
 * shot: the bench stood there and the fox stood beside it. The room has had the
 * other half since the `use` block arrived - you press E, you are put in a seat,
 * the body plays the thing's enter, hold and leave clips - and a `use` beat is
 * that, on a timeline.
 *
 * So for as long as the beat runs:
 *   - the thing behaves as if it were being used, which is the same switch as
 *     `triggered` (its `touch`, `near` and `use` deeds run) - but only for the
 *     beat, so a box that springs open when somebody reaches it springs open
 *     when they reach it rather than from the first frame;
 *   - an actor using a thing that *has* seats is put in the one the beat names,
 *     turned with the thing, and plays the thing's own clips. A thing with no
 *     seats is pressed rather than sat in, and the actor stays where they are.
 *
 * Pure and given the specs as an argument, the way the rest of
 * `@/domain/studio` is: a shot document carries a blueprint by reference (see
 * `BlockSpec.blueprint`), so the specs are whatever the space already loaded,
 * and a reader without them - the public player, the phone's frame export -
 * still gets the deeds and simply leaves the actor standing. The degrading a
 * missing blueprint already has: the wrong picture beats no picture.
 */

/** The shelf a shot's blueprint references resolve against, by id. */
export type Things = Readonly<Record<string, BlueprintSpec>>

/** The beat itself, as `@/domain/studio/action` declares it. */
export interface UseBeat {
  t: number
  duration: number
  /** Which prop, by its index in the shot's `blocks`. */
  prop: number
  /** Which of the thing's seats, when it has more than one. */
  seat: number
}

/** The parts of a prop this needs - where it is, how it is turned, what it is. */
export interface UsedProp {
  x: number
  top: number
  z: number
  /** Degrees about up, as every studio rotation is. */
  rotation: number
  scale: number
  blueprint?: string
}

/** A body in a seat, at a moment. Degrees, blocks, and the clip on screen. */
export interface Seated {
  x: number
  y: number
  z: number
  rotation: number
  clip: StudioClip
  /** Seconds into `clip`. */
  time: number
}

/**
 * Where a thing's floor is, for a prop whose `top` says where its cell ends.
 *
 * A prop's `top` is the top face of the cell it fills, so the floor it stands
 * on is a whole cell lower - the same reading `<Block>` gives a model from any
 * pack but bb10. A blueprint is modelled standing on its own floor, like those.
 */
export const thingFloor = (top: number) => top - 1

/**
 * Where seat `index` of a thing is, in the shot.
 *
 * The seat is authored in the thing's frame (resolved through its sockets by
 * `seatAt`), scaled with it - the blueprint's own scale times the author's -
 * and turned with it, by the same Y rotation the renderer gives the model. A
 * seat that names nothing falls back to the first, the room's rule in
 * `seatOf`.
 */
export function seatInShot(
  prop: UsedProp,
  spec: BlueprintSpec,
  index: number,
): { x: number; y: number; z: number } | null {
  const seats = spec.use?.seats ?? []
  const seat = seats[index] ?? seats[0]
  if (!seat) return null

  const local = seatAt(spec, seat)
  const scale = spec.scale * prop.scale
  const angle = (prop.rotation * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const x = local.x * scale
  const z = local.z * scale

  return {
    x: prop.x + x * cos + z * sin,
    y: thingFloor(prop.top) + local.y * scale,
    z: prop.z - x * sin + z * cos,
  }
}

/**
 * What the body plays during a use beat.
 *
 * The thing names its clips, and a studio body can play the built-in ones: a
 * hold of `sit` or `chair` is the rig's whole seat - down, held, up - which is
 * exactly what the composer's "sit on top" writes, so the beat goes through
 * `seatedAt` and gets the getting-up for free. Any other hold the pack knows by
 * name (`dance`, `idle`) plays as itself. A clip the space animated cannot be
 * resolved here and stands in the idle, which is what the room does for a body
 * that lacks one.
 *
 * An animal has no seat clips at all and stands in its idle - see `standIn`.
 */
export function clipWhileUsing(
  spec: BlueprintSpec,
  beat: UseBeat,
  t: number,
  rigged: boolean,
): { clip: StudioClip; time: number } {
  const elapsed = Math.max(0, t - beat.t)
  const hold = spec.use ? seatClip(spec.use, beat.seat) : null

  if (hold && isSeatClip(hold)) {
    if (!rigged) return { clip: 'idle', time: elapsed }
    return seatedAt({ t: beat.t, duration: beat.duration, chair: hold.startsWith('chair') }, t)
  }
  const named = hold ? asAvatarClip(hold) : null
  return { clip: named ?? 'idle', time: elapsed }
}

/**
 * Which props are being used at `t`, by anybody.
 *
 * What turns their `triggered` on for the frame. A set of indices rather than
 * of ids, because two props can be the same blueprint and only one of them is
 * the one being sat on.
 */
export function propsInUse(
  cast: readonly { actions: readonly ({ kind: string } & Partial<UseBeat>)[] }[],
  t: number,
): ReadonlySet<number> {
  const out = new Set<number>()
  for (const actor of cast) {
    for (const action of actor.actions) {
      if (action.kind !== 'use' || action.prop === undefined) continue
      const start = action.t ?? 0
      if (t >= start && t < start + (action.duration ?? 0)) out.add(action.prop)
    }
  }
  return out
}

/**
 * Where an actor is and what they play, while a use beat runs - or null when
 * the beat leaves them as they are.
 *
 * Null for a prop that is not a blueprint, a blueprint this reader cannot
 * resolve, and one with no seats: in all three the deeds still run (see
 * `propsInUse`) and the body is left to whatever else the shot says.
 */
export function seatedFor(
  beat: UseBeat,
  props: readonly UsedProp[],
  things: Things | undefined,
  t: number,
  rigged: boolean,
): Seated | null {
  const prop = props[beat.prop]
  const spec = prop?.blueprint ? things?.[prop.blueprint] : undefined
  if (!prop || !spec) return null

  const at = seatInShot(prop, spec, beat.seat)
  if (!at) return null

  const { clip, time } = clipWhileUsing(spec, beat, t, rigged)
  // Facing out of the piece the seat is on, as the room turns a seated body -
  // see `seatFacing`. Degrees, and the same sense as the prop's own turn.
  const seats = spec.use?.seats ?? []
  const facing = seatFacing(spec, seats[beat.seat] ?? seats[0])
  return { ...at, rotation: prop.rotation + facing * 90, clip, time }
}

/**
 * The prop indices after one is removed: the removed one is gone (null) and
 * everything after it moves down one.
 *
 * A beat points at a prop by index, so taking a prop out of the list would
 * silently re-aim every beat after it at its neighbour. The editor runs every
 * use beat through this when a prop goes, and drops the ones that answer null.
 */
export function afterRemoving(prop: number, removed: number): number | null {
  if (prop === removed) return null
  return prop > removed ? prop - 1 : prop
}

/**
 * The prop a fresh use beat should be aimed at: the nearest one that is a
 * thing off the shelf, or null when the shot has none.
 *
 * Nearest because the commonest use is "walk up to it and sit", and the
 * author has usually just walked the actor there; a beat aimed at prop one
 * across the field would teleport them to it.
 */
export function nearestUsable(
  props: readonly Pick<UsedProp, 'x' | 'z' | 'blueprint'>[],
  from: { x: number; z: number },
): number | null {
  let best: number | null = null
  let bestDistance = Infinity
  props.forEach((prop, index) => {
    if (!prop.blueprint) return
    const distance = Math.hypot(prop.x - from.x, prop.z - from.z)
    if (distance < bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}
