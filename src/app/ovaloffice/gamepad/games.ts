import 'server-only'
import type { Button } from '@kxb/gamepad'
import type { Moved } from '@kxb/gamepad/house'
import { levelSheet, sketchSheet } from '@/app/xp/_runtime/input/pad-sheet'
import PACKAGED from '@/app/ovaloffice/gamepad/games.json'
import { listBuiltinIds, readBuiltinDocument, readBuiltinOverlays } from '@/domain/xps/builtins'
import type { Client } from '@/es/store'

/** One game, as the backoffice moves its buttons. `id` is what an action is remembered by. */
export type PadGame = {
  game: string
  title: string
  actions: readonly { id: string; says: string; on: Button }[]
  /** What the game's own document asks for, over what its code says. */
  asked: Moved
}

/**
 * Every game there is a mapping for: the packages, the cafe and the house, and
 * the levels and sketches we ship.
 *
 * The packages' lists are in code that wants a screen, so they are written out in
 * ./games.json by `bun scripts/gamepad-games.ts`; its test fails when they are
 * stale. A level's is worked out from its document, whichever is being served.
 */
export async function padGames(supabase: Client): Promise<PadGame[]> {
  const overlays = await readBuiltinOverlays(supabase)
  const documents = await Promise.all((await listBuiltinIds(overlays)).map((id) => readBuiltinDocument(id, overlays)))
  const asked = new Map<string, Moved>()
  const levels: PadGame[] = []
  for (const document of documents) {
    if (!document) continue
    if (document.frame) {
      asked.set(document.frame.game, document.pad ?? {})
      continue
    }
    const sheet = document.sketch ? sketchSheet(document) : levelSheet(document, true)
    levels.push({
      game: document.id,
      title: document.name,
      asked: document.pad ?? {},
      actions: sheet.actions.map((action) => ({ id: action.id ?? action.key ?? action.says, says: action.says, on: action.on })),
    })
  }
  const packaged = PACKAGED.map((one): PadGame => ({ ...one, actions: one.actions.map((action) => ({ ...action, on: action.on as Button })), asked: asked.get(one.game) ?? {} }))
  return [...packaged, ...levels].sort((a, b) => a.title.localeCompare(b.title))
}
