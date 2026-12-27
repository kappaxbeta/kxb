import type { WorldPiece, WorldThing } from '@kxb/api'
import type { BlueprintSpec } from '@/domain/thingiverse/blueprint'
import { fusesIn } from '@/domain/thingiverse/fuses'
import { modelUrlFor } from '@/domain/thingiverse/models'
import { PIECE_ORIGIN, pieceTransform } from '@/domain/thingiverse/placement'
import type { ThingTuning } from '@/domain/thingiverse/thing-events'

/** The page kit, as `bun run phone:kit` writes it. See `src/app/world/_phone`. */
export const PHONE_KIT = '/xp/phone/kit.js'

/**
 * A blueprint's root model and its parts, resolved for drawing: the web's
 * `pieceTransform` for each, with the model id turned into its file. The root
 * stands at the thing's origin at the blueprint's scale; a part at its own
 * offset, turn and scale.
 */
export function thingPieces(spec: BlueprintSpec): WorldPiece[] {
  return [
    ...pieceOf(spec.model, PIECE_ORIGIN, 0, spec.scale),
    ...(spec.parts ?? []).flatMap((part) => pieceOf(part.model, part.at, part.turn, part.scale)),
  ]
}

function pieceOf(
  model: string,
  at: Parameters<typeof pieceTransform>[1],
  turn: number,
  scale: number,
): WorldPiece[] {
  const file = modelUrlFor(model)
  if (!file) return []
  const placed = pieceTransform(model, at, turn, scale)
  return [{ file, at: placed.position, turn, scale: placed.scale }]
}

/**
 * What makes a thing do something, for the kit's `createMachines`, and the
 * model each of its states wears. Nothing at all for plain furniture, which is
 * most of what stands in a room.
 */
export function thingLive(
  thing: { id: string; tuning: ThingTuning },
  spec: BlueprintSpec,
): Pick<WorldThing, 'live' | 'looks'> {
  const { actions, timeline, motion, states, fight, craft } = spec
  if (actions.length === 0 && !timeline && !motion && !states && !fight && !craft) return {}

  const looks: Record<string, WorldPiece> = {}
  for (const state of states?.states ?? []) {
    if (!state.model || state.model === spec.model) continue
    const [piece] = pieceOf(state.model, PIECE_ORIGIN, 0, spec.scale)
    if (piece) looks[state.name] = piece
  }

  return {
    live: {
      actions,
      timeline,
      motion,
      states,
      fight,
      craft,
      reach: thing.tuning.reach,
      wires: thing.tuning.wires,
      fuse: fusesIn([{ id: thing.id, blueprint: { spec } }]).length > 0,
    },
    ...(Object.keys(looks).length > 0 ? { looks } : {}),
  }
}
