/**
 * What you may take along after a room. Two at a time are offered, and every
 * one of them is a rule of its own, looked up by name where it matters.
 */
export const THINGS = {
  soup: { name: 'Hot Soup', does: 'Two hearts, now.', most: 99 },
  soda: { name: 'Heart Soda', does: 'Room for one more heart, and one heart.', most: 2 },
  tape: { name: 'Sharp Tape', does: 'Your hits do one more.', most: 1 },
  straw: { name: 'Long Straw', does: 'Your hits reach the tile behind as well.', most: 1 },
  skates: { name: 'Roller Skates', does: 'Knock somebody out and you may go again.', most: 1 },
  wrap: { name: 'Bubble Wrap', does: 'The first hit in every room does nothing.', most: 1 },
  cola: { name: 'Flat Cola', does: 'Wait a turn and your next hit does two more.', most: 1 },
  mat: { name: 'Welcome Mat', does: 'Everybody in a new room wipes their feet for two turns.', most: 1 },
  shades: { name: 'Mirror Shades', does: 'Anything that hits you gets one back.', most: 1 },
  card: { name: 'Loyalty Card', does: 'Every sixth one you knock out is a heart.', most: 1 },
  mixtape: { name: 'Mixtape', does: 'Your ghosts need two turns less between favours.', most: 2 },
  photo: { name: 'Group Photo', does: 'Your ghosts are ready the moment you walk in.', most: 1 },
} as const satisfies Record<string, { name: string; does: string; most: number }>

export type Thing = keyof typeof THINGS
export const THING_KINDS = Object.keys(THINGS) as Thing[]
/** No use to somebody with nobody. */
export const FOR_GHOSTS: readonly Thing[] = ['mixtape', 'photo']
