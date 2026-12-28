import { kindOf, nameOf, sortOf, type Item } from '../../../village'

/** Whether a present is a der, a die or a das. Seeds and saplings are all der. */
export const GENDER: Record<string, 'der' | 'die' | 'das'> = {
  tulip: 'die', daisy: 'die', poppy: 'der', lily: 'die', rose: 'die', peach: 'der', lemon: 'die', palm: 'die', melon: 'die', plum: 'die',
  chair: 'der', couch: 'das', lounger: 'die', towel: 'das', bed: 'das', table: 'der', rug: 'der', tile: 'der', gift: 'die', lamp: 'die', fern: 'der', fence: 'der',
  telly: 'der', column: 'die', ruin: 'der', boombox: 'die', sign: 'das', bust: 'der', cabinet: 'der', fountain: 'der', tub: 'der', tower: 'der', orb: 'die',
}
const WORDS = {
  der: { der: 'der', den: 'den', einen: 'einen', er: 'er', ihn: 'ihn', ihm: 'ihm' },
  die: { der: 'die', den: 'die', einen: 'eine', er: 'sie', ihn: 'sie', ihm: 'ihr' },
  das: { der: 'das', den: 'das', einen: 'ein', er: 'es', ihn: 'es', ihm: 'ihm' },
}
/** The pens write as if every present were a der. This puts in the one it is, and its name. */
export function withGift(line: string, item: Item): string {
  const words: Record<string, string> = { ...WORDS[sortOf(item) === 'seed' ? 'der' : (GENDER[kindOf(item)] ?? 'das')], gift: nameOf(item) }
  return line.replace(/\{(\p{L}+)\}/gu, (_, slot: string) => {
    const word = words[slot.toLowerCase()] ?? ''
    if (slot === slot.toUpperCase()) return word.toUpperCase()
    return slot[0] === slot[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word
  })
}
