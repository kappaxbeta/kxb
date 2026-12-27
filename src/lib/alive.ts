import type * as THREE from 'three'

/**
 * The clip a body brings for the bones the shared rig has not got.
 *
 * Every bought body is moved by one shared clip pack, and that pack knows a
 * person's 23 joints. A dragon also has a tail, wings, eyes, lids and a jaw,
 * and no clip in the pack has ever heard of them - so on the pack alone he
 * walks beautifully with a face like a mask. His own file therefore carries a
 * loop by this name that touches *only* those bones.
 *
 * Because the two never key the same bone, nothing has to be blended,
 * layered or masked: it plays at full weight under whatever else the body is
 * doing, for as long as the body exists. `critters.test.ts` holds the models to
 * that, since one shared bone in this clip would quietly halve every walk.
 *
 * In `src/lib` because both engines need it and they may not import each other.
 */
export const ALIVE_CLIP = 'Alive'

/**
 * Start the body's own loop, if it brought one. Returns the stop.
 *
 * `from` offsets the loop, so three dragons in a room do not blink as one.
 */
export function playAlive(
  mixer: THREE.AnimationMixer,
  animations: readonly THREE.AnimationClip[],
  root?: THREE.Object3D,
  from = 0,
): () => void {
  const clip = animations.find((one) => one.name === ALIVE_CLIP)
  if (!clip) return () => {}
  const action = mixer.clipAction(clip, root)
  action.reset().play()
  action.time = from * clip.duration
  return () => {
    action.stop()
  }
}
