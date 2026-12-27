import type { Face } from './face'

/** What the crowd throws. Free, and it waits in your hand until you want it. */
export const CROWD: readonly Face[] = [
  { id: 'rose', name: 'A Rose', cost: 0, kind: 'crowd', once: true, keeps: true, effects: [{ do: 'heal', n: 6 }], quip: 'Thorns included.' },
  { id: 'tomato', name: 'A Tomato', cost: 0, kind: 'crowd', once: true, keeps: true, effects: [{ do: 'hit', n: 9 }], quip: 'Meant for the other one.' },
  { id: 'tissues', name: 'Tissues', cost: 0, kind: 'crowd', once: true, keeps: true, effects: [{ do: 'guard', n: 9 }], quip: 'Three-ply.' },
  {
    id: 'loose-change',
    name: 'Loose Change',
    cost: 0,
    kind: 'crowd',
    once: true,
    keeps: true,
    effects: [
      { do: 'nerve', n: 1 },
      { do: 'draw', n: 1 },
    ],
    quip: 'And a button.',
  },
]

/** What rivals slip into your deck. */
export const JUNK: readonly Face[] = [
  { id: 'flyer', name: 'Flyer', cost: 1, kind: 'junk', once: true, effects: [], quip: 'Two for one on something.' },
]
