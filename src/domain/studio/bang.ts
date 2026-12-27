import type { Key } from '@/domain/studio/keys'
import type { BlockSpec, StudioScene } from '@/domain/studio/scene'
import type { Animated, ShotSpec } from '@/domain/studio/shot'

/**
 * A prop going off.
 *
 * In the document it is one key on the prop, called `explode`, and everything
 * else is worked out here: so it is dragged along the timeline, copied and undone
 * like any other key.
 *
 * A rocket has a picture for each thing it does - standing, fizzing, climbing,
 * open - and no way to become the next one: a prop in a shot is one model for as
 * long as the shot lasts. So the others are on the stage too, at no size at all,
 * and what happens is that they take turns. There from the start rather than as
 * they are needed, because a model that arrives late is a burst nobody saw.
 *
 * Anything else has no fuse and goes off where it stands.
 */

/** How long each part of it is on screen, and how long its own clip runs. */
const LIT = { shown: 1.8, clip: 0.9 }
const CLIMB = { shown: 0.7, clip: 1.2 }
const BURST = { shown: 1.6, clip: 1.6 }

/** The size of something that is not there yet, or any more. */
const GONE = 0

/** How big a burst opens, and how far over the launch, so the wide has all of it. */
const OPEN = { scale: 1.6, over: 0.1 }

/** The same, nearer the floor: a burst is made hovering, to hang over a rocket's stick. */
const HERE = { scale: 2, over: -1 }

const isRocket = (model: string) => /^fireworks\/rocket(_[a-z]+)?$/.test(model)

/** What the burst a rocket opens into is called. Everything else goes up in gold. */
const burstOf = (model: string) =>
  isRocket(model) ? model.replace('rocket', 'burst') : 'fireworks/burst'

/** How long it takes from the word to the dark. */
export function bangSeconds(model: string): number {
  return (isRocket(model) ? LIT.shown + CLIMB.shown : 0) + BURST.shown
}

/** The moment this prop goes off, or null for one that never does. */
const bangOf = (prop: Animated<BlockSpec>): number | null => prop.tracks.explode?.[0]?.t ?? null

/** The key that sets a prop off. */
export const explodeAt = (t: number): Key => ({ t, value: 1, ease: 'hold' })

/**
 * The props of a shot as plain props, with whatever any of them turns into.
 *
 * Those that are in the document keep their places at the front of the list,
 * because a prop's place is its name: it is what is selected, picked up and sat on.
 */
export function withBangs(blocks: readonly Animated<BlockSpec>[]): Animated<BlockSpec>[] {
  const parts = blocks.map((block) => {
    const at = bangOf(block)
    return at === null ? ([block] as const) : goingOff(block, at)
  })
  return [...parts.map(([block]) => block), ...parts.flatMap(([, ...after]) => after)]
}

/** One frame on its own, without the props that are not there in it. */
export function asStill(scene: StudioScene): StudioScene {
  return { ...scene, blocks: scene.blocks.filter((block) => block.scale > 0) }
}

/** A shot that does not end in the middle of a firework. */
export function longEnough(shot: ShotSpec): ShotSpec {
  const ends = shot.blocks.map((block) => {
    const at = bangOf(block)
    return at === null ? 0 : at + bangSeconds(block.model)
  })
  return { ...shot, duration: Math.max(shot.duration, ...ends) }
}

/** A prop, and everything it turns into from `at` onwards. The prop itself is first. */
function goingOff(
  prop: Animated<BlockSpec>,
  at: number,
): [Animated<BlockSpec>, ...Animated<BlockSpec>[]] {
  const key = (t: number, value: number): Key => ({
    t: Math.round(t * 1000) / 1000,
    value,
    ease: 'hold',
  })
  // Said and done: what comes out of here is plain props, and going through it
  // twice must not set off a second one.
  const tracks = { ...prop.tracks }
  delete tracks.explode
  const standing = {
    ...prop,
    tracks: { ...tracks, scale: [...(at > 0 ? [key(0, prop.scale)] : []), key(at, GONE)] },
  }

  // What it turns into is a model and nothing else. A thing off the shelf is drawn
  // by its blueprint whatever the model says, and a burst that kept it was the same
  // rocket, bigger.
  const plain = { ...prop }
  delete plain.blueprint
  delete plain.triggered

  let from = at
  const then = (
    model: string,
    { shown, clip }: typeof LIT,
    { scale, over }: typeof OPEN = { scale: 1, over: 0 },
  ): Animated<BlockSpec> => {
    const start = from
    from += shown
    return {
      ...plain,
      model,
      top: prop.top + over,
      // A prop's clip runs on the shot's clock and loops. This is the phase that
      // has it beginning when it is its turn.
      time: Math.ceil(start / clip) * clip - start,
      tracks: {
        scale: [
          ...(start > 0 ? [key(0, GONE)] : []),
          key(start, prop.scale * scale),
          key(from, GONE),
        ],
      },
    }
  }

  const after = isRocket(prop.model)
    ? [then(`${prop.model}_lit`, LIT), then(`${prop.model}_flying`, CLIMB)]
    : []
  return [
    standing,
    ...after,
    then(burstOf(prop.model), BURST, isRocket(prop.model) ? OPEN : HERE),
  ]
}
