import 'server-only'

import { modelUrl as skinUrl } from '@kxb/xp/packs'
import type { WorldBodyView } from '@kxb/api'
import { avatarUrl, isKnownAvatar, isSkinLook } from '@/domain/lounge/avatars'

/**
 * A look, as a body a phone can draw: the file, which kind of rig it is, and
 * the clip files that animate it.
 *
 * The phone cannot resolve a look itself. An animal is a path it could spell,
 * but a skin (`adventurers/Knight`) goes through the pack table in
 * `@kxb/xp/packs`, which is a thousand lines of catalogue the app does not
 * carry - and guessing produced exactly the bug this exists to end: the phone
 * walked you as your peep while every desktop drew your XP body, and drew
 * everybody else's XP body as a penguin. One person, two bodies.
 *
 * So the server resolves, in one place, for both questions the phone asks:
 * "what am I" (the world route) and "what are they" (the bodies route).
 *
 * The clip files are the web lounge's own (`skin-model.tsx` `CLIP_FILES`):
 * `General` carries Idle_A and Cheering, `MovementBasic` carries Walking_A and
 * Running_A - the four clips a lounge body plays. An animal carries its own
 * clips inside its file, so it needs none.
 *
 * Null for a look that is neither, so a forged presence entry cannot make a
 * phone fetch an arbitrary path.
 */
export const SKIN_CLIP_FILES = [
  '/xp/packs/animation/Rig_Medium/Rig_Medium_General.glb',
  '/xp/packs/animation/Rig_Medium/Rig_Medium_MovementBasic.glb',
]

export function bodyForLook(look: string): WorldBodyView | null {
  if (isKnownAvatar(look)) {
    return { look, file: avatarUrl(look), kind: 'peep', clipFiles: [] }
  }
  if (isSkinLook(look)) {
    const file = skinUrl(look)
    // `modelUrl` answers '' for a pack it does not know.
    if (!file) return null
    return { look, file, kind: 'skin', clipFiles: SKIN_CLIP_FILES }
  }
  return null
}
