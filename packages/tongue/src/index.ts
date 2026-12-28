/**
 * Games in the reader's language.
 *
 * A game keeps one `german.ts` with its sentences and makes its `t` there:
 *
 *     export const GERMAN = { 'Once more': 'Noch einmal', '{n} coins': '{n} Münzen' }
 *     export const t = tongue(GERMAN)
 *
 * `t('Once more')` is then a type error until there is German for it. The app
 * says which language is wanted by putting `Speaking` round the game.
 */
export { Speaking } from './speaking'
export { numeral, speak, spoken, type Tongue } from './spoken'
export { tongue, type Say, type Slots } from './tongue'
