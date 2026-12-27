import { NextResponse } from 'next/server'
import type { House } from '@kxb/gamepad/house'
import { readLayouts } from '@/domain/gamepad/layouts'
import { readWirings } from '@/domain/gamepad/wirings'
import { createClient } from '@/lib/supabase/server'

/**
 * Where the platform puts things on a gamepad, for whichever game is open.
 *
 * Asked for by the controls dock once a page has a game on it, and not read in the
 * layout: that would be a trip to the database for every page there is. The same
 * for everybody, so it may be kept for a minute. If it cannot be read, everything
 * is where the games put it.
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()
    // Without the one the other still counts.
    const [house, wirings] = await Promise.all([readLayouts(supabase), readWirings(supabase).catch(() => [])])
    return NextResponse.json({ ...house, wirings: wirings.map((one) => one.wiring) }, { headers: { 'cache-control': 'public, max-age=60, stale-while-revalidate=600' } })
  } catch {
    return NextResponse.json({ general: {}, games: {} } satisfies House, { headers: { 'cache-control': 'no-store' } })
  }
}
