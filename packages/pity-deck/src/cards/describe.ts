import type { Amount, Effect, Face, Tally } from './face'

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

/** On offer, how it grows. In your hand, that it does: the number there has already grown. */
function grows(n: Amount, now?: Now): string {
  if (typeof n === 'number') return ''
  const of = GROWS[n.of]
  if (now) return `, grows with ${of.with}`
  return n.per < 1 ? `, +1 for every ${1 / n.per} ${of.each}` : `, +${n.per} for every ${of.each}`
}

export function line(effect: Effect, now?: Now): string {
  switch (effect.do) {
    case 'hit': {
      const n = amount(effect.n, now, now?.hype ?? 0)
      const times = effect.times ?? 1
      return `Hit ${n}${TIMES[times] ?? `, ${times} times`}${grows(effect.n, now)}`
    }
    case 'guard':
      return `Guard ${amount(effect.n, now)}${grows(effect.n, now)}`
    case 'guilt':
      return `Guilt ${effect.n}`
    case 'static':
      return `Static ${effect.n}`
    case 'hype':
      return `Hype ${effect.n}`
    case 'heal':
      return `Heal ${effect.n}`
    case 'draw':
      return `Draw ${effect.n}`
    case 'nerve':
      return `Nerve +${effect.n}`
    case 'hurt':
      return `Lose ${effect.n} health`
  }
}

export function lines(face: Face, now?: Now): string[] {
  const said = face.effects.map((effect) => line(effect, now))
  if (face.kind === 'junk') said.push('Does nothing. Play it to get rid of it')
  else if (face.once) said.push('Once a fight')
  return said
}

/** The words with a rule behind them, for whoever has not met them yet. */
export const WORDS: readonly { word: string; means: string }[] = [
  { word: 'Nerve', means: 'What cards cost. You get three a turn.' },
  { word: 'Guard', means: 'Stops damage until your next turn.' },
  { word: 'Guilt', means: 'Takes that much off every hit they make. One wears off each turn.' },
  { word: 'Static', means: 'Damage at the start of their turn, past their guard. Fades by one.' },
  { word: 'Hype', means: 'Added to every hit for the rest of the fight.' },
]
