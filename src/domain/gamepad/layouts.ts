import { movedOf, type House, type Moved } from '@kxb/gamepad/house'
import type { Client } from '@/es/store'

/** The row that is about every game. No game may be called this. */
export const EVERY_GAME = 'all'

/** What the platform has set, for every game and for each. */
export async function readLayouts(supabase: Client): Promise<House> {
  const { data, error } = await supabase.from('gamepad_layouts').select('game, moved')
  if (error) throw new Error(`Failed to read the gamepad layouts: ${error.message}`)
  const rows = new Map((data ?? []).map((row): [string, Moved] => [row.game, movedOf(row.moved)]))
  const general = rows.get(EVERY_GAME) ?? {}
  rows.delete(EVERY_GAME)
  return { general, games: Object.fromEntries(rows) }
}
