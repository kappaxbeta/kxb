import 'server-only'
import { openLevelRoomFor } from '@/domain/rooms/level-room'
import type { RoomResult } from '@/domain/rooms/open'
import { resolvePlayableXp } from '@/domain/xps/playable'
import { type TenantContext, xpOpen } from '@/lib/tenant'

/**
 * Keep a level standing as a room, for both doors: the web's Play tab
 * (`pinXp`) and the phone's Arcade. The argument for a place rather than a match
 * is at `pinXp`; what is decided is decided here.
 */
export async function keepLevelAsRoom(
  context: TenantContext,
  reference: string,
  /** What to call the room. Blank means the level's own name. */
  name?: string,
): Promise<RoomResult> {
  if (!xpOpen(context)) {
    return { ok: false, error: 'XP is not switched on for this space' }
  }

  // One reference, uncapped - see `resolvePlayableXp` for the twenty-fifth game.
  const chosen = await resolvePlayableXp(context.supabase, context.tenant.id, reference)
  if (!chosen) return { ok: false, error: 'XP not found' }
  // The author's word, honoured at the door as well as in the rail that hides
  // the button: a level that took `freeplay` off itself is a game and not a
  // place, and a room of it is a room nobody was meant to be able to keep.
  if (!chosen.capabilities.includes('freeplay')) {
    return { ok: false, error: 'This level is set to battles only and cannot be kept as a room' }
  }

  // Trimmed here as well as by the schema, so a name of spaces is the default
  // rather than a validation message about something nobody typed.
  const called = (name ?? '').trim() || chosen.name

  /*
   * The door takes its number from the level, not from the host.
   *
   * §3's argument, and the reason `players` is on the document at all: a board
   * game for four is for four wherever it is opened, and a room whose capacity
   * somebody could raise would be handing the fifth player a seat that does not
   * exist. `openLevelRoomFor` ignores a number a room cannot be capped at.
   */
  return openLevelRoomFor(context, called, chosen.ref, chosen.players.max)
}
