import type { Rival } from './rival'

/** Act two: office equipment, and one dolphin. */
export const PLAZA: readonly Rival[] = [
  {
    id: 'answerphone',
    name: 'Answering Machine',
    act: 2,
    health: 72,
    turns: [
      {
        name: 'Beep',
        moves: [
          { do: 'static', n: 3 },
          { do: 'guard', n: 6 },
        ],
      },
      { name: 'Seven new messages', moves: [{ do: 'hit', n: 2, times: 7 }] },
      { name: 'Hang up', moves: [{ do: 'hit', n: 14 }] },
    ],
    talk: {
      hello: 'You have reached nobody. Leave a message.',
      again: 'You have. One. New. Grudge.',
      low: 'If you are calling to beat me, press one.',
      beaten: 'This mailbox is empty now. Thank you.',
      sorry: ['Message one: so close. Beep.', 'Message two: are you ok? Call us. Beep.', 'Message nine: everybody heard. Everybody. Beep.'],
    },
  },
  {
    id: 'dolphin',
    name: 'Chad, a Dolphin',
    act: 2,
    health: 92,
    turns: [
      { name: 'Splash about', moves: [{ do: 'hit', n: 6, times: 3 }] },
      {
        name: 'Do a flip',
        moves: [
          { do: 'guard', n: 10 },
          { do: 'hype', n: 2 },
        ],
      },
      { name: 'Belly flop', moves: [{ do: 'hit', n: 20 }] },
      { name: 'Eat a fish', moves: [{ do: 'heal', n: 8 }, { do: 'hit', n: 7 }] },
    ],
    talk: {
      hello: 'Eee! That means nothing personal.',
      again: 'Eee! That means again, again.',
      low: 'Eee. That one was sad.',
      beaten: 'I would like to go back on the poster.',
      sorry: ['Good hustle! Have a thing I found on the seabed.', 'Buddy. Buddy. Come here. Take it.', 'I am an animal and I am ashamed of what I did.'],
    },
  },
  {
    id: 'cursor',
    name: 'The Cursor',
    act: 2,
    boss: true,
    health: 136,
    turns: [
      { name: 'Click', moves: [{ do: 'hit', n: 14 }] },
      { name: 'Double click', moves: [{ do: 'hit', n: 10, times: 2 }] },
      {
        name: 'Hourglass',
        moves: [
          { do: 'guard', n: 14 },
          { do: 'hype', n: 2 },
        ],
      },
      {
        name: 'Drag you to the bin',
        moves: [
          { do: 'hit', n: 23 },
          { do: 'junk', n: 1 },
        ],
      },
    ],
    talk: {
      hello: 'I can close you.',
      again: 'Are you sure you want to continue? Y/Y',
      low: 'Not responding. Not responding.',
      beaten: 'Selected. Deleted. Well played.',
      sorry: ['You nearly had me cornered. Copy this.', 'Undo. Undo. I wanted to undo that for you.', 'I clicked on you and I regret it. Take the good one.'],
    },
  },
]
