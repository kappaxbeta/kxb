import type { Rival } from './rival'

/** Act three: the things that play while the sun goes down, and then the sun. */
export const SUMMIT: readonly Rival[] = [
  {
    id: 'cassette',
    name: 'Side B',
    act: 3,
    health: 129,
    turns: [
      { name: 'Drop the beat', moves: [{ do: 'hit', n: 20 }] },
      {
        name: 'Rewind',
        moves: [
          { do: 'heal', n: 12 },
          { do: 'guard', n: 10 },
        ],
      },
      { name: 'Drum fill', moves: [{ do: 'hit', n: 6, times: 5 }] },
      {
        name: 'Tape salad',
        moves: [
          { do: 'hit', n: 13 },
          { do: 'junk', n: 2 },
        ],
      },
    ],
    talk: {
      hello: 'Nobody ever plays me. Nobody.',
      again: 'Is this a rewind? I love those.',
      low: 'You will need a pencil for this.',
      beaten: 'Clunk. That was the good side.',
      sorry: ['You kept time. Mostly. Here, a bonus track.', 'I made you a tape. It is all apologies.', 'That was so sad that I recorded over it.'],
    },
  },
  {
    id: 'dialog',
    name: 'Error 404',
    act: 3,
    health: 151,
    turns: [
      {
        name: 'Something went wrong',
        moves: [
          { do: 'static', n: 4 },
          { do: 'hit', n: 11 },
        ],
      },
      {
        name: 'Installing updates',
        moves: [
          { do: 'hype', n: 3 },
          { do: 'guard', n: 12 },
        ],
      },
      { name: 'Many windows', moves: [{ do: 'hit', n: 7, times: 4 }] },
      { name: 'Fatal exception', moves: [{ do: 'hit', n: 28 }] },
    ],
    talk: {
      hello: 'Something went wrong. It was you.',
      again: 'Send error report? You ARE the error report.',
      low: 'Have you tried not doing that?',
      beaten: 'Problem solved. I was the problem.',
      sorry: ['You almost pressed OK. Here is an attachment.', 'We are sorry. We are really, really sorry. We mean it this time.', 'No solution found for how bad I feel.'],
    },
  },
  {
    id: 'sun',
    name: 'The Sun',
    act: 3,
    boss: true,
    health: 257,
    turns: [
      {
        name: 'Glare',
        moves: [
          { do: 'hit', n: 15 },
          { do: 'static', n: 3 },
        ],
      },
      { name: 'Golden hour', moves: [{ do: 'hit', n: 9, times: 3 }] },
      {
        name: 'Refuse to set',
        moves: [
          { do: 'guard', n: 18 },
          { do: 'hype', n: 3 },
        ],
      },
      { name: 'Midday', moves: [{ do: 'hit', n: 33 }] },
    ],
    talk: {
      hello: 'I have been setting for thirty years. Look at me.',
      again: 'And the sun came up again. That is a joke.',
      low: 'Is it getting dark, or is it me?',
      beaten: 'Finally. Good night, everybody.',
      sorry: ['You made me blink. I never blink.', 'I shine on everybody. On you, a little softer.', 'I have watched all of history. Oh, sweetheart.'],
    },
  },
]
