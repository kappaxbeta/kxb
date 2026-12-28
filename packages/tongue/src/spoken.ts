/**
 * The language games are speaking right now.
 *
 * One for the page and not a React context, because most of what a game says is
 * not said by a component: a card describes itself, a rival picks a line, a
 * canvas paints a word. English until somebody says otherwise, which is also
 * what a test gets.
 *
 * On the server two readers can share this for a moment. `Speaking` sets it
 * right before its game renders, and a game that still came out in the wrong
 * language is put right when the page hydrates.
 */
export type Tongue = 'en' | 'de'

let now: Tongue = 'en'

/** A language no game is written in is English. */
export function speak(locale: string | null | undefined): Tongue {
  now = locale?.toLowerCase().split('-')[0] === 'de' ? 'de' : 'en'
  return now
}

export const spoken = (): Tongue => now

/** A number the way it is written: 12,000 or 12.000. */
export const numeral = (n: number): string => n.toLocaleString(now === 'de' ? 'de-DE' : 'en-US')
