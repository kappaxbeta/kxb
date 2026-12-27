/**
 * What people type, before anybody else sees it.
 *
 * React already keeps it from being markup. What is left are the letters that
 * misbehave as letters: control codes, invisible ones, the ones that turn a
 * line of text round, and towers of accents that climb over the next excuse.
 */
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g
const TOWER = /(\p{M}{2})\p{M}+/gu

export function clean(text: string, most: number): string {
  const line = text.replace(/\s+/g, ' ').replace(INVISIBLE, '').replace(TOWER, '$1').trim()
  // By whole characters: half a smiley is not a character.
  return [...line].slice(0, most).join('').trim()
}
