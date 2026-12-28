import type { Amount, Effect, Face, Tally } from './face'
import { t } from '../german'

/**
 * What a card says on its face, read off what it does.
 *
 * With `now` it says what it would do this second: a card that grows shows the
 * number it has grown to, and hype is already in every hit.
 */
export interface Now {
  worth: (amount: Amount) => number
  hype: number
}

const GROWS: Record<Tally, { each: string; with: string }> = {
  losses: { each: 'fight you lost', with: 'fights lost' },
  missing: { each: 'health you miss', with: 'missing health' },
  taken: { each: 'damage taken this fight', with: 'damage taken' },
  guilt: { each: 'guilt on them', with: 'their guilt' },
  guard: { each: 'guard you have', with: 'your guard' },
}

const TIMES: Record<number, string> = { 1: '', 2: ', twice' }

function amount(n: Amount, now: Now | undefined, extra = 0): string {
  if (typeof n === 'number') return String(n + extra)
  if (now) return String(now.worth(n) + extra)
  return `${n.base}`
}

/** The sentence put together here is the English, and the key to the German one. ../german.test goes through every card there is. */
function said(sentence: string, n: string, of?: Amount): string {
  const per = typeof of === 'object' ? of.per : 1
  return t.any(sentence, { n, per, every: 1 / per })
}

/** On offer, how it grows. In your hand, that it does: the number there has already grown. */
function grows(n: Amount, now?: Now): string {
  if (typeof n === 'number') return ''
  const of = GROWS[n.of]
  if (now) return `, grows with ${of.with}`
  return n.per < 1 ? `, +1 for every {every} ${of.each}` : `, +{per} for every ${of.each}`
}

export function line(effect: Effect, now?: Now): string {
  switch (effect.do) {
    case 'hit': {
      const n = amount(effect.n, now, now?.hype ?? 0)
      const times = effect.times ?? 1
      return said(`Hit {n}${TIMES[times] ?? `, ${times} times`}${grows(effect.n, now)}`, n, effect.n)
    }
    case 'guard':
      return said(`Guard {n}${grows(effect.n, now)}`, amount(effect.n, now), effect.n)
    case 'guilt':
      return t('Guilt {n}', effect)
    case 'static':
      return t('Static {n}', effect)
    case 'hype':
      return t('Hype {n}', effect)
    case 'heal':
      return t('Heal {n}', effect)
    case 'draw':
      return effect.n === 1 ? t('Draw 1') : t('Draw {n}', effect)
    case 'nerve':
      return effect.n === 1 ? t('Nerve +1') : t('Nerve +{n}', effect)
    case 'hurt':
      return t('Lose {n} health', effect)
  }
}

export function lines(face: Face, now?: Now): string[] {
  const said = face.effects.map((effect) => line(effect, now))
  if (face.kind === 'junk') said.push(t('Does nothing. Play it to get rid of it'))
  else if (face.once) said.push(t('Once a fight'))
  return said
}

/**
 * The words with a rule behind them, for whoever has not met them yet. `word`
 * is English, because it is what a mark is looked up by; `means` is read in the
 * reader's language.
 */
export const WORDS: readonly { word: string; means: string }[] = [
  { word: 'Nerve', get means() { return t('What cards cost. You get three a turn.') } },
  { word: 'Guard', get means() { return t('Stops damage until your next turn.') } },
  { word: 'Guilt', get means() { return t('Takes that much off every hit they make. One wears off each turn.') } },
  { word: 'Static', get means() { return t('Damage at the start of their turn, past their guard. Fades by one.') } },
  { word: 'Hype', get means() { return t('Added to every hit for the rest of the fight.') } },
]
