import { asAvatarClip } from '@/domain/lounge/avatars'
import { isSeatClip, SEAT_CLIPS, type StudioClip } from '@/domain/studio/seat'

/**
 * Every clip a live body can be asked for by *name*: the pack's four, and the
 * six seats.
 *
 * ---------------------------------------------------------------------------
 * Why the seats are here now
 * ---------------------------------------------------------------------------
 * A blueprint's `use` block names clips, and for a long time the only names a
 * room could play were the animals' four plus whatever a space had keyed in
 * the animator - so a couch sat nobody down until somebody posed a sit by
 * hand. The rigged bodies already carried a real one: the shared `Rig_Medium`
 * pack sits on the floor and on a chair, and the lounge's skins already load
 * the file it is in (see `SkinModel`). So `sit` and `chair` are built in, and
 * the composer offers them beside the space's own clips.
 *
 * An animal still has no seat and stands in its idle instead - see `standIn`.
 * There is no honest way to fold a fox, and a body that stands on the cushion
 * is a truer picture of "this pack cannot sit" than one that sinks into it.
 *
 * Same type as the studio's, because it is the same vocabulary: one list of
 * what a body can do, read by the stills and by the room.
 */
export type BodyClip = StudioClip

/** The seat clips a blueprint may name, for the composer's pickers. */
export const BUILT_IN_SEAT_CLIPS = SEAT_CLIPS

/**
 * A clip name off a blueprint, as one a body can play by name.
 *
 * Null for anything else - which includes every clip a space animated, since
 * those are resolved against the space's own list and handed down built. A
 * space that keyed its own `sit` still wins, the same way its own `dance`
 * does: `BodyModel.pose` beats `clip`.
 */
export function asBodyClip(name: string | null): BodyClip | null {
  if (!name) return null
  return asAvatarClip(name) ?? (isSeatClip(name) ? name : null)
}
