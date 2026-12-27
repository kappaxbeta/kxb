import type { BlockPlacement } from '@/domain/lounge/events'
import {
  WORLD_TEMPLATES,
  type WorldTemplate,
  type WorldTemplateId,
} from '@/domain/lounge/templates'
import type { PickableWorld } from '@/domain/scenes/pickable-world'

/**
 * The ready-made grounds, as sets a scene can stand in.
 *
 * The lounge and the battle wizard have offered the living room, the club and
 * the rest since they were written, and nothing that stages a *scene* could:
 * those pickers read published worlds, and a template is a function rather than
 * a row. So each one gets an id here, and from then on it is a world like any
 * other to everything that holds a world id.
 *
 * ---------------------------------------------------------------------------
 * Why the ids are written down rather than derived
 * ---------------------------------------------------------------------------
 * A set is stored as a uuid - in a saved scene, in a link, in the show bible -
 * and all three parsers refuse anything else. `uuidv5` would give stable ones
 * but needs `node:crypto`, and the pickers draw these in the browser. Keyed on
 * `WorldTemplateId`, so a ground added without an id is a type error.
 *
 * Never change one. It is in documents nobody can migrate.
 */
export const GROUND_SET_IDS: Record<WorldTemplateId, string> = {
  pitch: '73c65f91-dad3-41d5-b606-3801f292d7c9',
  race: '2f8ea15c-6fbf-4f87-a29d-e9778757cf35',
  cage: 'eb01f6f8-972a-474c-846a-6d3fb9c49c21',
  club: 'c248d856-666d-4c56-aa02-1ab89a6067f3',
  'living-room': 'df1b34f0-84b7-4cf9-a74a-79fdcb2ed557',
  'demo-island': '8a85e7c9-0d4c-4322-a7e4-0fa3bb92212a',
  flats: '55d30625-5446-41ca-808f-7ea104203f49',
}

/** The ground behind a set id, or undefined for a world that is a row. */
export function groundOfSet(id: string): WorldTemplate | undefined {
  const wanted = id.toLowerCase()
  return WORLD_TEMPLATES.find((template) => GROUND_SET_IDS[template.id] === wanted)
}

/**
 * A ground's blocks, arranged to be filmed rather than walked in.
 *
 * Only the living room differs. A scene is played on a few metres around the
 * origin and watched from +z, and as a room to stand in it has a coffee table
 * on that spot and a wall in front of the lens. So as a set the furniture moves
 * two cells towards the audience, the table goes to the side, and it has three
 * walls, like every living room that has ever been on one.
 */
export function groundSetBlocks(ground: WorldTemplate): BlockPlacement[] {
  // One block to a cell, and the last one laid wins - what the lounge's chunks do
  // with a plan. The rug is laid over the floorboards, not instead of them, and
  // drawing both is two surfaces flickering through each other.
  const cells = new Map(
    ground.plan().blocks.map((block) => [`${block.x},${block.y},${block.z}`, block]),
  )
  const blocks = [...cells.values()]
  if (ground.id !== 'living-room') return blocks

  const front = Math.max(...blocks.map((block) => block.z))
  return blocks
    .filter((block) => block.z !== front || block.y === 0)
    .map((block) => {
      const table = block.y > 0 && Math.abs(block.x) <= 1 && block.z >= 1 && block.z <= 2
      return { ...block, x: table ? block.x + 5 : block.x, z: block.z + 2 }
    })
}

/** Every ground, as the pickers list them. */
export function groundSets(): PickableWorld[] {
  return WORLD_TEMPLATES.map((template) => ({
    id: GROUND_SET_IDS[template.id],
    name: template.name,
    blocks: null,
    poster: null,
    origin: 'platform',
    spaceName: null,
    shelf: 'builtin',
  }))
}
