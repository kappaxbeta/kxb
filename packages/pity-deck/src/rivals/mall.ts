import type { Rival } from './rival'

/** Act one: things that stand in a shopping mall at night. */
export const MALL: readonly Rival[] = [
  {
    id: 'palm',
    name: 'Kevin, a Palm',
    act: 1,
    health: 40,
    turns: [
      { name: 'Frond slap', moves: [{ do: 'hit', n: 8 }] },
      {
        name: 'Rustle',
        moves: [
          { do: 'hit', n: 6 },
          { do: 'guard', n: 4 },
        ],
      },
      { name: 'Coconut', moves: [{ do: 'hit', n: 12 }] },
    ],
    talk: {
      hello: 'Oh. Hi. I am plastic, if that helps.',
      again: 'You came back! Nobody comes back.',
      low: 'You are watering me with violence.',
      beaten: 'Fair. I was getting dusty.',
      sorry: ['That was close. Here, it was behind my pot.', 'I feel awful. I do not even have feelings. Take this.', 'You lost to a decoration. Please take my best thing.'],
    },
  },
  {
    id: 'vending',
    name: 'Vend-O-Matic',
    act: 1,
    health: 58,
    turns: [
      { name: 'Three cans', moves: [{ do: 'hit', n: 5, times: 3 }] },
      {
        name: 'Special offer',
        moves: [
          { do: 'hit', n: 8 },
          { do: 'junk', n: 1 },
        ],
      },
      { name: 'Tip over', moves: [{ do: 'hit', n: 18 }] },
    ],
    talk: {
      hello: 'EXACT CHANGE ONLY.',
      again: 'WELCOME BACK, VALUED CUSTOMER.',
      low: 'PLEASE DO NOT SHAKE THE MACHINE.',
      beaten: 'OUT OF ORDER. THANK YOU.',
      sorry: ['YOU WERE 10 CENTS SHORT. ENJOY.', 'THIS ONE IS ON THE HOUSE.', 'MANAGER CALLED. MANAGER IS CRYING. TAKE ANYTHING.'],
    },
  },
  {
    id: 'bust',
    name: 'Marcus, a Bust',
    act: 1,
    boss: true,
    health: 107,
    turns: [
      {
        name: 'Pose',
        moves: [
          { do: 'guard', n: 8 },
          { do: 'hype', n: 2 },
        ],
      },
      { name: 'Stern look', moves: [{ do: 'hit', n: 14 }] },
      { name: 'Quote himself', moves: [{ do: 'hit', n: 6, times: 3 }] },
      { name: 'Fall on you', moves: [{ do: 'hit', n: 23 }] },
    ],
    talk: {
      hello: 'I had an empire. And arms.',
      again: 'The obstacle returns. I wrote about this.',
      low: 'This too shall chip.',
      beaten: 'I will meditate on this. I have the time.',
      sorry: ['A noble defeat. Those are the annoying ones.', 'Be like the rock. Actually, do not. Have this.', 'I have seen Rome fall and that was worse. Here.'],
    },
  },
]
