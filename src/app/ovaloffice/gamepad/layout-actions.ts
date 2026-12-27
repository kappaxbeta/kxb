'use server'

import { revalidatePath } from 'next/cache'
import { GENERAL, movedOf, type Moved } from '@kxb/gamepad/house'
import { recordBackofficeAction } from '@/domain/backoffice/audit'
import { padGames } from '@/app/ovaloffice/gamepad/games'
import { EVERY_GAME } from '@/domain/gamepad/layouts'
import { requireBackofficeSection } from '@/lib/backoffice'

export type LayoutResult = { ok: true } | { ok: false; error: string }

/**
 * Where one game's buttons start out, or with `all` every game's.
 *
 * Nothing moved is no row: that is how "where the game put them" is spelled.
 * Games that are open pick it up the next time their page is loaded.
 */
export async function saveLayout(game: string, asked: Moved): Promise<LayoutResult> {
  const { user, admin } = await requireBackofficeSection('gamepad', 'write')

  const known = game === EVERY_GAME ? GENERAL.map((action) => action.id) : (await padGames(admin)).find((one) => one.game === game)?.actions.map((action) => action.id)
  if (!known) return { ok: false, error: 'There is no game by that name.' }

  const moved = movedOf(asked)
  const names = Object.keys(moved)
  if (names.length !== Object.keys(asked).length || names.some((name) => !known.includes(name))) return { ok: false, error: 'One of those is not an action of this game, or not a button.' }
  if (new Set(Object.values(moved)).size !== names.length) return { ok: false, error: 'Two actions are on one button.' }

  const { error } =
    names.length === 0
      ? await admin.from('gamepad_layouts').delete().eq('game', game)
      : await admin.from('gamepad_layouts').upsert({ game, moved, updated_by: user.id, updated_at: new Date().toISOString() }, { onConflict: 'game' })
  if (error) return { ok: false, error: `Could not save that: ${error.message}` }

  const whose = game === EVERY_GAME ? 'every game' : game
  await recordBackofficeAction({
    actor: user,
    section: 'gamepad',
    action: names.length === 0 ? 'gamepad.reset' : 'gamepad.move',
    summary: names.length === 0 ? `Put the gamepad buttons back for ${whose}` : `Moved ${names.length} gamepad button${names.length === 1 ? '' : 's'} for ${whose}`,
    detail: { game, moved },
  })

  revalidatePath('/ovaloffice/gamepad')
  return { ok: true }
}
