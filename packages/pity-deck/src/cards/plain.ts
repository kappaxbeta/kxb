import type { Face } from './face'

/**
 * What winning gives you: better than a starter card, worse than anything a
 * rival would hand you out of pity. Winners get a handshake.
 */
export const PLAIN: readonly Face[] = [
  { id: 'elbow', name: 'Elbow', cost: 1, kind: 'plain', effects: [{ do: 'hit', n: 9 }], quip: 'Excuse me.' },
  {
    id: 'double-tap',
    name: 'Double Tap',
    cost: 1,
    kind: 'plain',
    effects: [{ do: 'hit', n: 4, times: 2 }],
    quip: 'To like. Twice, so you did not.',
  },
  { id: 'umbrella', name: 'Umbrella', cost: 1, kind: 'plain', effects: [{ do: 'guard', n: 8 }], quip: 'Indoors. Bold.' },
  {
    id: 'second-wind',
    name: 'Second Wind',
    cost: 1,
    kind: 'plain',
    effects: [
      { do: 'guard', n: 5 },
      { do: 'draw', n: 1 },
    ],
    quip: 'The first one was no good.',
  },
  {
    id: 'loud-shirt',
    name: 'Loud Shirt',
    cost: 1,
    kind: 'plain',
    effects: [
      { do: 'hit', n: 5 },
      { do: 'guard', n: 4 },
    ],
    quip: 'Flamingos. So many flamingos.',
  },
  { id: 'dial-tone', name: 'Dial Tone', cost: 1, kind: 'plain', effects: [{ do: 'static', n: 4 }], quip: 'Mum needs the phone.' },
  {
    id: 'puppy-eyes',
    name: 'Puppy Eyes',
    cost: 1,
    kind: 'plain',
    effects: [
      { do: 'guilt', n: 2 },
      { do: 'guard', n: 4 },
    ],
    quip: 'Practised in a mirror.',
  },
  { id: 'slow-clap', name: 'Slow Clap', cost: 2, kind: 'plain', effects: [{ do: 'hit', n: 16 }], quip: 'Clap. Clap.' },
  {
    id: 'energy-drink',
    name: 'Energy Drink',
    cost: 0,
    kind: 'plain',
    once: true,
    effects: [{ do: 'nerve', n: 2 }],
    quip: 'Tastes like purple.',
  },
  {
    id: 'small-talk',
    name: 'Small Talk',
    cost: 0,
    kind: 'plain',
    effects: [
      { do: 'hit', n: 2 },
      { do: 'draw', n: 1 },
    ],
    quip: 'So. Weather.',
  },
  {
    id: 'folding-chair',
    name: 'Folding Chair',
    cost: 2,
    kind: 'plain',
    effects: [
      { do: 'guard', n: 10 },
      { do: 'hit', n: 7 },
    ],
    quip: 'Seats one. Hits one.',
  },
  {
    id: 'overtime',
    name: 'Overtime',
    cost: 1,
    kind: 'plain',
    effects: [
      { do: 'hurt', n: 3 },
      { do: 'hit', n: 13 },
    ],
    quip: 'Unpaid.',
  },
  {
    id: 'pep-talk',
    name: 'Pep Talk',
    cost: 1,
    kind: 'plain',
    once: true,
    effects: [{ do: 'hype', n: 2 }],
    quip: 'You can do it. Probably. Statistically.',
  },
  {
    id: 'elevator-music',
    name: 'Elevator Music',
    cost: 1,
    kind: 'plain',
    effects: [
      { do: 'static', n: 2 },
      { do: 'draw', n: 1 },
    ],
    quip: 'Going up. Slowly.',
  },
]
