import type { HouseId } from './land'
import type { Critter, Me } from './state'

/**
 * Who else lives here.
 *
 * Whichever two you did not pick are your neighbours, and one of your own kind
 * keeps the stall, so all three are always in the village whoever you are.
 * Worked out from who you are and never saved: change your colour and the
 * stall keeper politely changes theirs.
 */
export interface Neighbour {
  id: Exclude<HouseId, 'home'> | 'stall'
  kind: Critter
  colour: string
  name: string
  /** A few things they say, in turn. */
  lines: readonly string[]
}

/** The colours each of them comes in, as the end of a file name. The first is the one they were born in. */
export const COLOURS: Record<Critter, readonly string[]> = {
  kappa: ['', 'Orange', 'Gold', 'Toxic', 'Green', 'Mint', 'Frost', 'Blue', 'Purple', 'Pink', 'Choco', 'Midnight'],
  turtle: ['', 'Mint', 'Toxic', 'Gold', 'Orange', 'Red', 'Pink', 'Purple', 'Blue', 'Frost', 'Choco', 'Midnight'],
  butterfly: ['', 'Frost', 'Mint', 'Green', 'Toxic', 'Gold', 'Orange', 'Red', 'Pink', 'Purple', 'Choco', 'Midnight'],
}
export const FILES: Record<Critter, string> = { kappa: 'Kappa', turtle: 'KappaTurtle', butterfly: 'KappaButterfly' }
/** A body's file, without folder or ending: `KappaTurtle_Mint`. */
export const fileOf = (kind: Critter, colour: string): string => `${FILES[kind]}${colour ? `_${colour}` : ''}`

const NAMES: Record<Critter, { home: string; stall: string }> = {
  kappa: { home: 'Kappa', stall: 'Mango' },
  turtle: { home: 'Tortu', stall: 'Shelby' },
  butterfly: { home: 'Flutter', stall: 'Mirabel' },
}

const LINES: Record<Critter, readonly string[]> = {
  kappa: [
    'I tried to help the apples along by breathing on them. Do not do that.',
    'A bench by the river would be nice. I would sit on it. I sit on anything.',
    'I am not scary. I checked with the pond.',
    'If you plant a tree today, it is a tree by supper. This is a very quick village.',
  ],
  turtle: [
    'No hurry. The fruit comes back whether you watch it or not.',
    'I carry my house with me and I still bought a second one. Do not tell anybody.',
    'The beach is best in the evening. Bring a blanket.',
    'I walked to the bridge this morning. I should be back from it by tonight.',
  ],
  butterfly: [
    'I have opinions about your flowers. Good ones. Mostly.',
    'Violets by the door, sunflowers at the back. Trust me.',
    'Somebody left a lantern out last night and it was the prettiest thing.',
    'I was a caterpillar once. I ate a whole hedge. I regret nothing.',
  ],
}

const STALL_LINES: readonly string[] = ['Seeds, saplings, somewhere to sit. And I buy fruit, any fruit.', 'Take your time. The counter is not going anywhere.']

export function castOf(me: Pick<Me, 'kind' | 'colour'>): Neighbour[] {
  const others = (['kappa', 'turtle', 'butterfly'] as const).filter((kind) => kind !== me.kind)
  const houses = ['west', 'east'] as const
  return [
    { id: 'stall', kind: me.kind, colour: me.colour === 'Gold' ? 'Mint' : 'Gold', name: NAMES[me.kind].stall, lines: STALL_LINES },
    ...others.map((kind, index) => ({ id: houses[index], kind, colour: '', name: NAMES[kind].home, lines: LINES[kind] })),
  ]
}
