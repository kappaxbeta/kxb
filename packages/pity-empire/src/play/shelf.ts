import { t } from '../german'

/**
 * How a save reads on the shelf. What the game itself wrote on it is English
 * whoever wrote it, because the other player may read something else; a name
 * somebody thought of is left alone.
 */
export const titled = (name: string): string => name.replace(/ · (1 player|together|against)(?= \(\d+\)|$)/, (_, mode: string) => ` · ${t.any(mode)}`)

export const noted = (note: string): string =>
  note.split(' · ').map((part) => part.replace(/^(\d+) (planets?|people)$/, (_, n: string, what: string) => t.any(`{n} ${what}`, { n }))).join(' · ')
