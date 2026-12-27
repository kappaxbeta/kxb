'use client'

import { useAnimations, useGLTF } from '@react-three/drei'
import { type RefObject, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { type GlitchUniforms, wear } from '@/app/world/_canvas/body-shader'
import { LEGS, splitForFeet, UPPER } from '@/app/world/lounge/_canvas/feet'
import { lead } from '@/app/world/lounge/_canvas/lead'
import { playAlive } from '@/lib/alive'
import { type Gait } from '@/domain/lounge/avatars'
import type { BodyClip } from '@/domain/lounge/body-clips'
import { RIGGED_CLIPS } from '@/domain/studio/rig'
import { isSeatClip } from '@/domain/studio/seat'

/**
 * A bought skin, standing in the lounge.
 *
 * ---------------------------------------------------------------------------
 * Why this is a second component and not a branch inside AvatarModel
 * ---------------------------------------------------------------------------
 * The two bodies are different in the one way a renderer cares about. A peep
 * is seven nodes animated by transform, so a plain `clone(true)` is enough and
 * the clips ride inside the animal's own file. A skin is a *skinned* mesh on
 * the dummy's 23-joint rig, which needs `SkeletonUtils.clone` to rebind, and
 * its clips live in a separate pack shared by every character - so the two
 * disagree about how to clone, where clips come from, and what a clip is
 * called. One component doing both would be two components sharing a name.
 *
 * Provenance: the loading half is the lobby's `XpBody`
 * (src/app/tenants/lobby.tsx), which drew the first skinned character outside
 * the XP runtime. The rim and the clip cross-fade are `AvatarModel`'s, next
 * door. This is the copy-do-not-import rule the creator doc sets out for the
 * two engines, applied to a body that has to stand in the lounge's scene while
 * being made of the games' parts.
 */

type SkinModelProps = {
  /** A qualified catalogue id: `adventurers/Knight`. */
  model: string
  clip?: BodyClip
  /** What the legs do while `clip` is the dance. See `BodyModel.feet`. */
  feet?: Gait
  /** A clip the space made, ready to play. See `BodyModel`. */
  pose?: THREE.AnimationClip | null
  fade?: number
  ignoreRay?: boolean
  rim?: THREE.Color | null
  /** A bad connection drawn on the body, or null. See `AvatarModel.glitch`. */
  glitch?: RefObject<GlitchUniforms> | null
}

/**
 * The lounge's four clips, in the rig's vocabulary.
 *
 * The rig has no dance, and `Cheering` is the closest thing it does have -
 * arms up, on the spot, unmistakably pleased - which is what dancing is for
 * here. Better a gesture that reads than a T-pose that does not.
 */
const CLIP_FILES = {
  general: '/xp/packs/animation/Rig_Medium/Rig_Medium_General.glb',
  movement: '/xp/packs/animation/Rig_Medium/Rig_Medium_MovementBasic.glb',
  simulation: '/xp/packs/animation/Rig_Medium/Rig_Medium_Simulation.glb',
} as const

const RIG_CLIP: Record<BodyClip, string> = {
  // The seats, in the studio's spelling of the pack's names - one table for
  // the stills and the room, so a sit looks the same in a shot and on a couch.
  ...RIGGED_CLIPS,
  idle: 'Idle_A',
  walk: 'Walking_A',
  run: 'Running_A',
  dance: 'Cheering',
}

/**
 * Getting into a seat and out of it: moments, played once and held.
 *
 * The mixer loops everything by default, and a `sit-down` that looped would
 * sit down, pop up and sit down again for as long as the room waits before
 * handing over to the hold - see `ENTER_MS` in `use-things`.
 */
const isMoment = (clip: BodyClip) => isSeatClip(clip) && clip.includes('-')

/** Play once and stay on the last frame. See `isMoment`. */
function holdAtEnd(action: THREE.AnimationAction): void {
  action.setLoop(THREE.LoopOnce, 1)
  action.clampWhenFinished = true
}

/**
 * How fast to play each clip, so a skin steps at the cadence the world moves.
 *
 * The two packs disagree, and by a lot. A peep's walk cycle is 0.5s and its
 * run is 0.25s; the rig's are 1.067s and 0.8s - so a Knight played at 1x takes
 * less than half the steps a fox takes to cross the same floor, which is the
 * feet-sliding, stuttering gait this fixes. The clips are in-place (measured:
 * no net root translation over either loop), so cadence is the only thing that
 * ties the animation to the movement, and nothing else can compensate.
 *
 * The peep is the reference rather than a speed in metres, because the peeps
 * are what the lounge has always looked like: matching them makes a skin walk
 * the way everybody in the room already walks, at every speed the world runs
 * at. Idle and the cheer are left alone - neither is tied to going anywhere.
 *
 *   walk  1.067 / 0.5  = 2.13
 *   run   0.8   / 0.25 = 3.2
 */
const CLIP_RATE: Record<BodyClip, number> = {
  idle: 1,
  walk: 2.13,
  run: 3.2,
  dance: 1,
  // Not tied to going anywhere, so played as authored.
  sit: 1,
  'sit-down': 1,
  'sit-up': 1,
  chair: 1,
  'chair-down': 1,
  'chair-up': 1,
}

/**
 * How much a skin shrinks to stand beside a peep.
 *
 * `BUILT_IN_BODY_SCALE` from the XP engine, written out rather than imported
 * for the reason at the top: 0.75 puts the dummy's 2.4 units at a person's
 * height, and the peeps are already drawn at theirs. A skin at authored size
 * stands a head taller than everybody it is talking to.
 */
const SKIN_SCALE = 0.75

/**
 * Keyed by the model, for the reason `AvatarModel` gives at length: a mixer
 * caches its bindings under the root it was handed, so a re-dressed body keeps
 * driving the skeleton it no longer has and stands stone still.
 */
export function SkinModel(props: SkinModelProps) {
  return <SkinBody key={props.model} {...props} />
}

function SkinBody({
  model,
  clip = 'idle',
  feet,
  pose = null,
  fade = 0.2,
  ignoreRay = false,
  rim = null,
  glitch = null,
}: SkinModelProps) {
  /**
   * The catalogue's path scheme is its id - `adventurers/Knight` is that file -
   * so no lookup table is needed, and none is imported.
   */
  const dressed = useGLTF(`/xp/packs/${model}.glb`)

  // Three files, because the rig splits its clips by kind and the lounge wants
  // one from each: idle from the general set, walk and run from movement,
  // cheering from simulation.
  const general = useGLTF(CLIP_FILES.general)
  const movement = useGLTF(CLIP_FILES.movement)
  const simulation = useGLTF(CLIP_FILES.simulation)

  /**
   * The pack's clips, and the dance cut at the waist. See `splitForFeet`.
   *
   * The halves are built here, once, and ride in the same array - so they are
   * bound by the same `useAnimations` call as the whole clips and the array
   * keeps one identity for the life of the body, which the note below is
   * about.
   */
  const animations = useMemo(() => {
    const whole = [...general.animations, ...movement.animations, ...simulation.animations]
    const named = (name: string) => whole.find((one) => one.name === name)
    const gaits = [named(RIG_CLIP.walk), named(RIG_CLIP.run)].filter(
      (one): one is THREE.AnimationClip => one !== undefined,
    )
    return [...whole, ...splitForFeet(gaits, named(RIG_CLIP.dance))]
  }, [general.animations, movement.animations, simulation.animations])

  /**
   * `SkeletonUtils.clone`, not `scene.clone(true)`.
   *
   * A skinned mesh holds references to the bones it is weighted to. A plain
   * clone copies the mesh and the bones separately and leaves the copy pointing
   * at the *original's* skeleton, so every body wearing the same skin collapses
   * onto whichever one moved last. This is the difference the file header calls
   * out, and it is the whole reason a peep can get away with the cheaper call.
   */
  const body = useMemo(() => {
    const copy = cloneSkinned(dressed.scene)
    if (ignoreRay) {
      copy.traverse((node) => {
        node.userData.ignoreRay = true
      })
    }
    return copy
  }, [dressed.scene, ignoreRay])

  /**
   * The party rim and the glitch, on this body's own materials.
   *
   * Same argument as `AvatarModel`'s, and the same patch: see `wear`.
   */
  useEffect(() => wear(body, { rim, glitch: glitch?.current ?? null }), [body, rim, glitch])

  const group = useRef<THREE.Group>(null)

  /**
   * The rig's clips, plus whatever the space made. See `AvatarModel`.
   *
   * This is the body a space-made clip is *for*: the animator poses the dummy,
   * and every skin in the pack carries the same skeleton down to the bone name
   * - `hips`, `upperarm.l`, `handslot.r` - so a wave keyed on the mannequin
   * plays on a knight without anything being retargeted.
   */
  /**
   * The pack's clips only, and the space's kept out of this list on purpose.
   *
   * `useAnimations` rebuilds its whole action set whenever the array it is
   * given changes identity, and the array used to gain and lose the space's
   * clip as `pose` came and went. So starting a clip did not blend badly - it
   * had *nothing to blend from*: every action was thrown away and rebuilt, the
   * gait among them, and the body snapped to the new clip's first frame from
   * wherever the rebuild left it. Reported as a clip always starting from the
   * same place instead of from where the body was.
   *
   * Kept stable, the gait's actions survive a clip starting and ending, which
   * is what makes a crossfade possible at all.
   */
  const { actions, mixer } = useAnimations(animations, group)

  /** The bones the pack has no clip for - a tail, a jaw. See `playAlive`. */
  useEffect(() => {
    const root = group.current
    return root ? playAlive(mixer, dressed.animations, root, Math.random()) : undefined
  }, [dressed.animations, mixer])

  /** What is playing now, so the next thing can fade *from* it. */
  const playing = useRef<THREE.AnimationAction | null>(null)

  /**
   * The dance's top half, while the feet are doing something else.
   *
   * Its own ref rather than a cleanup, because the effect below re-runs when
   * the feet change from a walk to a run, and a cleanup that faded the arms out
   * so the next run could fade them back in would dip the whole upper body
   * into the bind pose for a fifth of a second every time somebody sped up.
   * Kept running across those changes; swapped only when the answer changes.
   */
  const upperPlaying = useRef<THREE.AnimationAction | null>(null)

  useEffect(() => {
    /**
     * The gait, the pose, or both.
     *
     * Both when the pose is *additive*, which is what a clip that leaves part
     * of the body alone is built as - see `toClip`. A wave is arms, and
     * somebody waving while crossing the room should keep walking; a sit-down
     * is a whole body and replaces the gait outright.
     */
    const layered = pose?.blendMode === THREE.AdditiveAnimationBlendMode
    const wholeBody = !pose || layered

    /**
     * Dancing on the move: the legs walk or run, the rest keeps dancing.
     *
     * Two half clips at full weight rather than a blend of two whole ones -
     * see `splitForFeet` for why a blend reads as a shrug. The legs half goes
     * through `lead` like any gait, so it fades from and to whatever the feet
     * were doing; the upper half rides on top and is kept in its own ref.
     */
    const onTheMove = clip === 'dance' && feet !== undefined && wholeBody
    const gait = onTheMove
      ? actions[RIG_CLIP[feet] + LEGS]
      : wholeBody
        ? actions[RIG_CLIP[clip]]
        : null
    const upper = onTheMove ? (actions[RIG_CLIP.dance + UPPER] ?? null) : null
    const stepping = onTheMove ? feet : clip

    /**
     * The space's own clip, bound here rather than added to the list above.
     *
     * `mixer.clipAction` is exactly what `useAnimations` does internally, so
     * this shares the body's one mixer, one clock and one blend - it is only
     * kept off the array so that the array never changes identity. Bound inside
     * the effect because it needs the group, and a ref may not be read while
     * rendering.
     */
    const root = group.current
    const extra = pose && root ? mixer.clipAction(pose, root) : null

    if (gait) {
      // Set before playing, so the first frame is already at the right cadence
      // rather than stepping once slowly and then catching up.
      gait.setEffectiveTimeScale(CLIP_RATE[stepping])
      if (isMoment(stepping)) holdAtEnd(gait)
      lead(gait, playing, fade)
    }
    if (upperPlaying.current !== upper) {
      upperPlaying.current?.fadeOut(fade)
      if (upper) {
        upper.setEffectiveTimeScale(CLIP_RATE.dance)
        upper.reset().fadeIn(fade).play()
      }
      upperPlaying.current = upper
    }
    if (extra) {
      // A space's own clip runs at the speed it was keyed at: the rate table is
      // a correction for the *pack's* clips against this world's walking speed,
      // and a clip authored here was authored against nothing.
      extra.setEffectiveTimeScale(1)
      // Layered clips ride on top rather than taking over, so they never become
      // the thing the next change fades from - a wave ending should hand back
      // to the walk that was underneath it the whole time.
      if (layered) extra.reset().fadeIn(fade).play()
      else lead(extra, playing, fade)
    }

    // Fading out rather than stopping, so walk -> idle does not snap mid-stride.
    return () => {
      if (layered) extra?.fadeOut(fade)
    }
  }, [actions, clip, fade, feet, mixer, pose])

  return (
    <group ref={group} scale={SKIN_SCALE}>
      <primitive object={body} />
    </group>
  )
}
