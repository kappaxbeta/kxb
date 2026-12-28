import { spoken } from './spoken'

export type Slots = Readonly<Record<string, string | number>>

/**
 * One game's way of saying things. The English is the key and what is printed
 * in English; German is looked up by it.
 *
 * Where one English word needs two German ones, the key says which is meant
 * after a bar: `t('Draw|a tie')` prints "Draw", and is not `t('Draw|a card')`.
 */
export interface Say<Key extends string> {
  (sentence: Key, slots?: Slots): string
  /**
   * For a sentence that arrives as data: a name out of a catalogue, a refusal
   * off the wire. One without German comes back in English.
   */
  any(sentence: string, slots?: Slots): string
}

const bare = (sentence: string): string => sentence.split('|', 1)[0]!

/** `{n}` becomes the slot called `n`. One that was not given stays, so that it is seen. */
const filled = (sentence: string, slots: Slots | undefined): string =>
  slots ? sentence.replace(/\{(\w+)\}/g, (hole, name: string) => String(slots[name] ?? hole)) : sentence

export function tongue<const German extends Readonly<Record<string, string>>>(german: German): Say<Extract<keyof German, string>> {
  const say = (sentence: string, slots?: Slots): string =>
    filled((spoken() === 'de' && Object.hasOwn(german, sentence) ? german[sentence] : undefined) ?? bare(sentence), slots)
  return Object.assign(say, { any: say })
}
