import { NextResponse } from 'next/server'
import type { StandingsResponse } from '@kxb/api'
import { displayNameFrom, readUsernames } from '@/domain/profile/username-queries'
import { readLeaderboard, readStreak } from '@/domain/streaks/queries'
import { requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Your run in this space, and everybody's.
 *
 * The one screen in the app that is a ranking, and the first thing in the
 * product that ranks people against each other at all - which is why it is
 * *streaks* rather than anything competitive. Showing up is the only thing
 * being counted.
 *
 * Both halves come from the same query pair the web page uses, including the
 * part that is not obvious: a run that has gone cold sorts as zero however tall
 * it once was, and is kept in the list rather than dropped, because "you had a
 * twelve-day run and it lapsed" is worth seeing.
 *
 * Names are resolved here. Ids that reach a phone are ids a phone has to turn
 * into people, and it has nothing to do it with.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { user, supabase, tenant } = door.context

  const [streak, board] = await Promise.all([
    readStreak(supabase, tenant.id, user.id),
    readLeaderboard(supabase, tenant.id),
  ])

  const names = await readUsernames(
    supabase,
    board.map((row) => row.userId),
  )

  const body: StandingsResponse = {
    streak: {
      current: streak.current,
      longest: streak.longest,
      total: streak.total,
      lastDay: streak.lastDay,
      countedToday: streak.countedToday,
    },
    board: board.map((row) => ({
      userId: row.userId,
      username: displayNameFrom(names, row.userId),
      streak: row.streak,
      longest: row.longest,
      alive: row.alive,
      lastDay: row.lastDay,
    })),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
