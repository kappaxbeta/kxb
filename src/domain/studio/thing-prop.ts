import { isBuildable } from '@/domain/builder/catalogue'
import { isKnownModel } from '@/domain/lounge/palette'
import type { BlockSpec } from '@/domain/studio/scene'
import type { BlueprintSpec } from '@/domain/thingiverse/blueprint'

/**
 * A new prop that *is* a thing off the shelf.
 *
 * The Props panel could already turn a prop into a blueprint after the fact -
 * add a stone, select it, pick "Or a thing" - which is a two-step detour for
 * the commonest reason to open the shelf at all. The shelf list adds one
 * directly, and this is what it adds.
 *
 * The one decision in it is `model`. A blueprint prop still carries a plain
 * model, because that is what a reader who cannot resolve the reference draws
 * (see `BlockSpec.blueprint`), and the scene parser drops any block whose model
 * it does not know - which includes every `xp:` model a blueprint may be built
 * from. So the thing's own root is used where the parser would keep it, and a
 * crate where it would not: a prop that vanished from the link on the next
 * load would be a much worse fallback than the wrong box.
 */
export const FALLBACK_MODEL = 'crate'

/** The plain model a blueprint prop falls back to. See the note above. */
export function fallbackModel(spec: Pick<BlueprintSpec, 'model'>): string {
  return isKnownModel(spec.model) || isBuildable(spec.model) ? spec.model : FALLBACK_MODEL
}

/**
 * The block for blueprint `id`, standing on the floor at a spot.
 *
 * Size one, because the blueprint already carries its own scale and the prop's
 * is a multiplier on top - see `BlueprintProp`. Not triggered: a thing that
 * vanishes on touch would vanish the moment it was placed. A `use` beat is the
 * way to make somebody touch it, for as long as they do.
 */
export function propFromBlueprint(
  id: string,
  spec: Pick<BlueprintSpec, 'model'>,
  spot: { x: number; z: number },
): BlockSpec {
  return {
    model: fallbackModel(spec),
    blueprint: id,
    x: spot.x,
    top: 1,
    z: spot.z,
    rotation: 0,
    time: 0,
    scale: 1,
    tint: null,
    pitch: 0,
    roll: 0,
  }
}
