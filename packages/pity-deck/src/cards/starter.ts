import type { Face } from './face'

/** What you turn up with. Ten cards, and none of them is a good one. */
export const STARTER: readonly Face[] = [
  { id: 'poke', name: 'Poke', cost: 1, kind: 'starter', effects: [{ do: 'hit', n: 6 }], quip: 'It is something.' },
  { id: 'flinch', name: 'Flinch', cost: 1, kind: 'starter', effects: [{ do: 'guard', n: 5 }], quip: 'A classic.' },
  {
    id: 'sigh',
    name: 'Audible Sigh',
    cost: 0,
    kind: 'starter',
    effects: [{ do: 'guilt', n: 2 }],
    quip: 'They heard that.',
  },
]

export const STARTING_DECK: readonly string[] = [
  'poke',
  'poke',
  'poke',
  'poke',
  'poke',
  'flinch',
  'flinch',
  'flinch',
  'flinch',
  'sigh',
]
