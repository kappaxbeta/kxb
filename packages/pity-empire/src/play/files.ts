import { t } from '../german'
import { readGame, type Game } from '../sim'

/** A war as a file on somebody's own disk. Plain JSON: it can be read, mailed and kept for ever. */
export function downloadGame(game: Game, name: string): void {
  const blob = new Blob([JSON.stringify({ game: 'pity-empire', name, state: game })], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pity-empire'}.pity-empire.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}

export async function readFile(file: File): Promise<{ name: string; game: Game }> {
  if (file.size > 3_000_000) throw new Error(t('That file is too big to be a Pity Empire save.'))
  let raw: unknown
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw new Error(t('That file is not a Pity Empire save.'))
  }
  const box = raw as { state?: unknown; name?: unknown } | null
  const game = readGame(box && typeof box === 'object' && 'state' in box ? box.state : raw)
  if (!game) throw new Error(t('That file is not a Pity Empire save, or it is from a newer version.'))
  return { name: typeof box?.name === 'string' && box.name.trim() ? box.name.trim().slice(0, 60) : file.name.replace(/(\.pity-empire)?\.json$/, '').slice(0, 60) || t('Uploaded war'), game }
}
