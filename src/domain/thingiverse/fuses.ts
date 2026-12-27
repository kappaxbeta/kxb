import type { BlueprintSpec } from '@/domain/thingiverse/blueprint'
import { LIGHT } from '@/domain/thingiverse/starters'

/**
 * The things in a room with a fuse to light, by id.
 *
 * Anything whose machine answers to the word a launch tube shouts, so a rocket
 * somebody redrew at the bench still goes up with the rest.
 */
export function fusesIn(
  things: readonly { id: string; blueprint: { spec: BlueprintSpec } | null }[],
): string[] {
  return things
    .filter((thing) =>
      thing.blueprint?.spec.states?.states.some((state) =>
        state.changes?.some((change) => change.when === 'signal' && change.value === LIGHT),
      ),
    )
    .map((thing) => thing.id)
}
