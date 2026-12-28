import { translator, type XpDocument } from '@kxb/xp'

/**
 * What a level calls itself, to this reader.
 *
 * The document carries its own translations - see `@kxb/xp`'s `./words` - so a
 * shelf in German reads the German a level brought and the author's own words
 * where it brought none.
 *
 * **No locale means the words as written**, and leaving it out is an answer
 * rather than an omission: a name on its way into a row - a match called after
 * its level, a magazine entry - is read by everybody in the space, so it must
 * not be in the language of whoever pressed the button.
 */
export function saidOf(
  document: Pick<XpDocument, 'name' | 'blurb' | 'words'>,
  locale?: string,
): { name: string; blurb: string | null } {
  const say = locale ? translator(document.words, locale) : (text: string) => text
  return { name: say(document.name), blurb: document.blurb ? say(document.blurb) : null }
}
