import type { ArcadeLevel } from '@kxb/api'
import { fightable } from '@/domain/battle/xp-rules'
import type { ShelfRow } from '@/domain/magazine/shelf'
import type { RoomView } from '@/domain/rooms/queries'
import { playableAlone } from '@/domain/xps/solo'

/**
 * One shelf row, as the phone is told about it.
 *
 * A row whose level is gone (`xp` null) is still sent from the magazine: it is
 * on the shelf, somebody can put it back, and leaving it out would be a shelf
 * that says "empty" while the web shows a row. It simply cannot be played.
 */
export function toArcadeLevel(row: ShelfRow, rooms: RoomView[] = []): ArcadeLevel {
  // The room already standing as this level, so the app offers the way in
  // rather than a second one of it.
  const room = rooms.find((one) => one.xpRef === row.ref)
  const xp = row.xp
  return {
    ref: row.ref,
    shelvedAs: row.shelvedAs,
    name: row.name,
    blurb: row.blurb,
    cover: xp?.cover ?? null,
    source: xp?.source ?? 'store',
    draft: xp?.draft ?? false,
    // The question `createBattle` refuses on, asked before a button is drawn.
    battle: xp !== null && fightable(xp),
    solo: xp !== null && playableAlone(xp, row.needs),
    // What `keepLevelAsRoom` refuses on, asked before a button is drawn.
    keepable: xp !== null && xp.capabilities.includes('freeplay'),
    room: room ? { id: room.roomId, slug: room.slug } : null,
    players: xp?.players ?? null,
    scoreLimit: xp?.scoreLimit ?? null,
    timeLimit: xp?.timeLimit ?? null,
  }
}
