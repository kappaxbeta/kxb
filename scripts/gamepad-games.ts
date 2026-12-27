/**
 * What each packaged game does with a gamepad, written out for the backoffice.
 *
 *     bun scripts/gamepad-games.ts
 *
 * A game's list lives beside its engine, in a function that wants that engine to
 * make it. The list itself never touches it: it is made at once, and everything
 * that reaches for a canvas is inside something nobody calls here.
 */
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { idOf, type Action, type Sheet } from '@kxb/gamepad'
import { deskPadDict } from '@/app/i18n/desk-pad'
import { deskActions } from '@/app/world/_hooks/desk-pad'

const TO = 'src/app/ovaloffice/gamepad/games.json'
type Listed = { game: string; title: string; actions: { id: string; says: string; on: string }[] }

/** Stands in for an engine, or for a game's own words. Whatever is asked of it is another one. */
const nobody = (name: string): unknown =>
  new Proxy(() => {}, { get: (_, key) => (key === Symbol.toPrimitive || key === 'toString' ? () => name : nobody(String(key))), apply: () => nobody(name) })

const list = ({ game, title, actions }: Pick<Sheet, 'game' | 'title'> & { actions: readonly Action[] }): Listed => ({
  game,
  title: String(title),
  actions: actions.map((action) => ({ id: idOf(action), says: String(action.says), on: action.on })),
})

async function sheetsIn(file: string): Promise<Sheet[]> {
  const { PAD, padSheet, padSheets, WORDS } = await import(file)
  if (PAD) return [PAD]
  const engine = WORDS ?? nobody('')
  return padSheets ? Object.values(padSheets(engine)) : [padSheet(engine, () => {})]
}

export async function collect(): Promise<Listed[]> {
  const files = readdirSync('packages').flatMap((name) => [`packages/${name}/src/gamepad.ts`, `packages/${name}/src/play/gamepad.ts`].filter((file) => existsSync(file)))
  const sheets = await Promise.all(files.map((file) => sheetsIn(`${process.cwd()}/${file}`)))
  const words = deskPadDict('en')
  const rooms = ([['cafe', 'dream-restaurant', words.cafe], ['home', 'peepz-world', words.home]] as const).map(([place, game, title]) => ({ game, title, actions: deskActions(place, words) }))
  return [...sheets.flat(), ...rooms].filter((sheet) => sheet.actions.length > 0).map(list).sort((a, b) => (a.game < b.game ? -1 : 1))
}

if (import.meta.main) {
  const all = await collect()
  writeFileSync(TO, `${JSON.stringify(all, null, 2)}\n`)
  console.log(`${all.length} games in ${TO}`)
}
