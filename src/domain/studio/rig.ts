import type { StudioClip } from '@/domain/studio/seat'

/**
 * What a rigged body - a skin, `pack/Name` - needs to stand in a scene: the
 * shared clip files, the names of the four studio verbs in them, and the size
 * that puts it on a peep's grid.
 *
 * Moved out of `@/app/world/shots/pieces` so the phone's scene route can send
 * the same three facts the web stage draws with, rather than a copy of them
 * drifting in an installed app. `pieces.tsx` imports them from here.
 */

/**
 * Where the rigged bodies' shared clips live.
 *
 * The same two files the XP runtime fetches (see the note on `SOURCES` in
 * `@/app/xp/_runtime/body/skinned`, whose path this deliberately repeats
 * rather than imports - that module is a live-room thing built around a frame
 * loop, and everything in this file is posed by hand). `Idle_A` is in
 * `General`; the walk and run are in `MovementBasic`; the seats are in
 * `Simulation`, the third file, which the lounge's skins already load.
 *
 * Always all three, rather than the seat file only when somebody sits: a
 * body that changed component the moment a sit beat started would suspend
 * mid-shot, and a recording would capture the frame it was missing in.
 */
export const RIGGED_CLIP_SOURCES = [
  '/xp/packs/animation/Rig_Medium/Rig_Medium_MovementBasic.glb',
  '/xp/packs/animation/Rig_Medium/Rig_Medium_General.glb',
  '/xp/packs/animation/Rig_Medium/Rig_Medium_Simulation.glb',
]

/**
 * The studio's clips, in the shared pack's names.
 *
 * `dance` maps to the idle on purpose: the rig has no dance, and the runtime
 * already gives the same honest answer (see `poseFor` in the XP body's motion
 * module). A dancing knight is what the pose track is for. The seats are the
 * other way round - clips only a rigged body has; see `@/domain/studio/seat`.
 */
export const RIGGED_CLIPS: Record<StudioClip, string> = {
  idle: 'Idle_A',
  walk: 'Walking_A',
  run: 'Running_A',
  dance: 'Idle_A',
  sit: 'Sit_Floor_Idle',
  'sit-down': 'Sit_Floor_Down',
  'sit-up': 'Sit_Floor_StandUp',
  chair: 'Sit_Chair_Idle',
  'chair-down': 'Sit_Chair_Down',
  'chair-up': 'Sit_Chair_StandUp',
}

/**
 * What shrinks a dummy-rig body onto the peep's metre grid.
 *
 * The XP runtime's `PLAYER_SCALE`, repeated rather than imported: that
 * constant lives beside the half-megabyte generated catalogue, and this file
 * is in the marketing pages' bundle. A knight drawn at 1 stands a head over
 * the tallest peep and reads as a different product.
 */
export const RIGGED_SCALE = 0.71
