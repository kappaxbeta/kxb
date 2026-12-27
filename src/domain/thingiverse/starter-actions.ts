'use server'

import { drawBlueprint, type ThingiverseResult } from '@/domain/thingiverse/actions'
import { sameItem } from '@/domain/thingiverse/craft'
import { listBlueprints } from '@/domain/thingiverse/queries'
import { allStarters } from '@/domain/thingiverse/starters'
import { requireTenant } from '@/lib/tenant'

/**
 * Start a blueprint from one ready-made thing.
 *
 * `drawBlueprint` with the spec looked up here, so every gate, the ceiling and
 * the price are the ones an empty blueprint gets. What this adds is a free name:
 * an item is a *word* resolved against the shelf, and two things called "Bun"
 * make every recipe naming one a coin toss.
 */
export async function drawStarter(slug: string, starterId: string): Promise<ThingiverseResult> {
  const starter = allStarters().find((one) => one.id === starterId)
  if (!starter) return { ok: false, error: 'No such template.' }

  const { supabase, tenant, user } = await requireTenant(slug)
  const shelf = await listBlueprints(supabase, tenant.id, user.id)
  const taken = (name: string) => shelf.some((entry) => sameItem(entry.name, name))

  let name = starter.name
  for (let n = 2; taken(name); n++) name = `${starter.name} ${n}`

  // Public, as a whole set is: a board can only take a bun the room can see.
  return drawBlueprint(slug, { name, spec: starter.spec, visibility: 'public' })
}
