import 'server-only'
import { resolveFeatures } from '@/domain/flags/queries'
import type { Client } from '@/es/store'

/**
 * Does getting into a game cost nothing here?
 *
 * `docs/product/economy.md` §2.1. The switch is `free_play` in the backoffice,
 * and it waives what stands *between a player and a game*: the stake, a level's
 * one-time price, and the door price of a room that is a level. Everything that
 * happens after somebody is in - wins, knockouts, a lost round - is the
 * economy's as before.
 *
 * Its own file because two subjects ask it, a match and a door, and neither
 * should have to import the other to find out.
 *
 * A failed lookup answers `false`, and that charges nobody by accident: the
 * same failed lookup resolves `economy` to off, and every charge asks that too.
 */
export async function playIsFree(supabase: Client, tenantId: string): Promise<boolean> {
  const features = await resolveFeatures(supabase, tenantId)
  return features.free_play === true
}
