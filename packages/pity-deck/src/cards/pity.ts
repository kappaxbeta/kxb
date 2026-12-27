import type { Face } from './face'

/**
 * What losing gives you. This is the good part of the game.
 *
 * Three sizes, by how sorry the rival was. Even the smallest beats anything in
 * ./plain, because that is the one rule everything else hangs off: a win is
 * progress, a loss is a better deck.
 *
 * Several of these count your misfortune (losses, missing health, damage
 * taken), so a deck built on losing keeps being about losing.
 */
export const PITY: readonly Face[] = [
  // --- Sorry -----------------------------------------------------------------
  {
    id: 'participation-trophy',
    name: 'Participation Trophy',
    cost: 1,
    kind: 'sorry',
    effects: [
      { do: 'hit', n: 10 },
      { do: 'guard', n: 6 },
    ],
    quip: 'You were there.',
  },
  { id: 'sympathy-card', name: 'Sympathy Card', cost: 0, kind: 'sorry', effects: [{ do: 'draw', n: 2 }], quip: 'Signed by everybody but one.' },
  {
    id: 'fruit-basket',
    name: 'Fruit Basket',
    cost: 0,
    kind: 'sorry',
    once: true,
    effects: [
      { do: 'heal', n: 8 },
      { do: 'draw', n: 1 },
    ],
    quip: 'Mostly melon.',
  },
  { id: 'there-there', name: 'There, There', cost: 1, kind: 'sorry', effects: [{ do: 'guard', n: 13 }], quip: 'Pat. Pat.' },
  {
    id: 'sob-story',
    name: 'Sob Story',
    cost: 1,
    kind: 'sorry',
    effects: [
      { do: 'guilt', n: 3 },
      { do: 'draw', n: 2 },
    ],
    quip: 'And THEN the dog left.',
  },
  { id: 'crocodile-tears', name: 'Crocodile Tears', cost: 1, kind: 'sorry', effects: [{ do: 'static', n: 7 }], quip: 'Salty. Conducts well.' },
  {
    id: 'pat-on-the-head',
    name: 'Pat on the Head',
    cost: 0,
    kind: 'sorry',
    effects: [{ do: 'hit', n: 7 }],
    quip: 'A little too hard.',
  },

  // --- So sorry --------------------------------------------------------------
  {
    id: 'rock-bottom',
    name: 'Rock Bottom',
    cost: 1,
    kind: 'so-sorry',
    effects: [{ do: 'hit', n: { base: 10, per: 0.5, of: 'missing' } }],
    quip: 'Solid ground, at least.',
  },
  {
    id: 'victim-card',
    name: 'Victim Card',
    cost: 1,
    kind: 'so-sorry',
    effects: [{ do: 'hit', n: { base: 8, per: 5, of: 'losses' } }],
    quip: 'Played face up.',
  },
  {
    id: 'guilt-trip',
    name: 'Guilt Trip',
    cost: 1,
    kind: 'so-sorry',
    effects: [
      { do: 'guilt', n: 3 },
      { do: 'hit', n: { base: 2, per: 4, of: 'guilt' } },
    ],
    quip: 'Packed for a week.',
  },
  {
    id: 'security-blanket',
    name: 'Security Blanket',
    cost: 1,
    kind: 'so-sorry',
    effects: [
      { do: 'guard', n: 15 },
      { do: 'draw', n: 1 },
    ],
    quip: 'Has a name. It is Gary.',
  },
  {
    id: 'casserole',
    name: 'Casserole',
    cost: 0,
    kind: 'so-sorry',
    once: true,
    effects: [
      { do: 'heal', n: 10 },
      { do: 'nerve', n: 2 },
    ],
    quip: 'From a neighbour. Return the dish.',
  },
  {
    id: 'group-hug',
    name: 'Group Hug',
    cost: 2,
    kind: 'so-sorry',
    effects: [
      { do: 'guard', n: 18 },
      { do: 'hit', n: 18 },
    ],
    quip: 'Nobody can breathe.',
  },
  {
    id: 'broken-record',
    name: 'Broken Record',
    cost: 1,
    kind: 'so-sorry',
    effects: [{ do: 'hit', n: 5, times: 4 }],
    quip: 'Sorry. Sorry. Sorry. Sorry.',
  },
  {
    id: 'whip-round',
    name: 'Whip-Round',
    cost: 0,
    kind: 'so-sorry',
    effects: [
      { do: 'nerve', n: 1 },
      { do: 'draw', n: 1 },
    ],
    quip: 'Eleven of twelve people gave.',
  },

  // --- Heartbroken -----------------------------------------------------------
  {
    id: 'plot-armor',
    name: 'Plot Armor',
    cost: 1,
    kind: 'heartbroken',
    effects: [{ do: 'guard', n: 26 }],
    quip: 'You are needed in the next scene.',
  },
  {
    id: 'deus-ex',
    name: 'Deus Ex Machina',
    cost: 2,
    kind: 'heartbroken',
    effects: [{ do: 'hit', n: 45 }],
    quip: 'The writers felt terrible.',
  },
  {
    id: 'charity-match',
    name: 'Charity Match',
    cost: 0,
    kind: 'heartbroken',
    effects: [
      { do: 'hit', n: 10 },
      { do: 'guard', n: 10 },
    ],
    quip: 'All proceeds go to you.',
  },
  {
    id: 'main-character',
    name: 'Main Character',
    cost: 1,
    kind: 'heartbroken',
    once: true,
    effects: [
      { do: 'hype', n: 6 },
      { do: 'draw', n: 2 },
    ],
    quip: 'The song is about you now.',
  },
  {
    id: 'broken-heart',
    name: 'Broken Heart',
    cost: 1,
    kind: 'heartbroken',
    effects: [
      { do: 'static', n: 11 },
      { do: 'guilt', n: 4 },
    ],
    quip: 'You can hear it from here.',
  },
  {
    id: 'refund',
    name: 'Full Refund',
    cost: 1,
    kind: 'heartbroken',
    effects: [{ do: 'hit', n: { base: 12, per: 1, of: 'taken' } }],
    quip: 'No receipt needed. Look at you.',
  },
  {
    id: 'happy-ending',
    name: 'Happy Ending',
    cost: 1,
    kind: 'heartbroken',
    once: true,
    effects: [
      { do: 'heal', n: 24 },
      { do: 'guard', n: 12 },
      { do: 'draw', n: 1 },
    ],
    quip: 'Test audiences insisted.',
  },
]
