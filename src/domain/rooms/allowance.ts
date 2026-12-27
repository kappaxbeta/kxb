import 'server-only'
import type { RoomsResponse } from '@kxb/api'
import { limitFor } from '@/domain/billing/quota'
import type { RoomView } from '@/domain/rooms/queries'
import type { TenantContext } from '@/lib/tenant'

/**
 * How many rooms a space holds, and how many it may.
 *
 * For showing beside the button, before the press. `placesFull` is still what
 * refuses, and counts the same way: levels apart from rooms, unlisted ones
 * included - so `rooms` has to be the whole list.
 */
export async function roomAllowance(
  context: TenantContext,
  rooms: RoomView[],
): Promise<NonNullable<RoomsResponse['allowance']>> {
  const { supabase, tenant } = context
  const levels = rooms.filter((room) => room.xpRef !== null).length

  const [maxRooms, maxLevels] = await Promise.all([
    limitFor(supabase, tenant.id, tenant.tier, 'xoPlaces'),
    limitFor(supabase, tenant.id, tenant.tier, 'xpPlaces'),
  ])

  return {
    rooms: { held: rooms.length - levels, max: maxRooms },
    levels: { held: levels, max: maxLevels },
  }
}
