import { neighbours } from './land'
import type { Solid } from './solids'
import { boxSolid } from './solids'
import type { Place, Thing, Village, Who } from './state'

/**
 * The club under the square. A small way in, and rather more room downstairs
 * than there is square on top of it. It is dark until somebody finds the switch.
 */
export const KIOSK = { x: -4, z: -2.1, w: 2.2, d: 1.2, h: 2.3, door: 1.4 } as const
export const clubStep = { x: KIOSK.x, z: KIOSK.z + KIOSK.d / 2 + 1 } as const
export const CLUB = { w: 6.5, d: 5.5, mat: 5 } as const
export const BOOTH = { x: 0, z: -4.4, w: 3, d: 1, h: 1.05 } as const
/** What whoever plays the records stands on, to see and be seen over them. */
export const STAGE = 0.6
export const SWITCH = { x: 2.6, z: -5.3 } as const
export const STACKS = [{ x: -4.8, z: -4.5 }, { x: 4.8, z: -4.5 }] as const
/** The dance floor, in tiles from its middle. */
export const FLOOR = { x: 3, near: 2, far: -3 } as const

export const TRACKS = ['Night Bus', 'Elevator to Nowhere', 'Acid Rainforest'] as const
export const BPM = 132
/** Counted from the wall clock, so that two people in one club nod at the same moment. */
export const beatAt = (now: number): number => (now / 60_000) * BPM

const thing = (kind: string, x: number, z: number, turn: number, id: number): Thing => ({ id, kind, place: 'club', x, y: 0, z, turn })
export const CLUB_THINGS: readonly Thing[] = [
  thing('couch', -6, 0.5, 1, -201), thing('couch', 6, 0.5, 3, -202), thing('table', -6, 2, 0, -203), thing('table', 6, 2, 0, -204), thing('fern', -6, 4, 0, -205), thing('fern', 6, 4, 0, -206), thing('orb', -6, -2, 0, -207), thing('orb', 6, -2, 0, -208),
]
export const clubSolids = (): Solid[] => [boxSolid(BOOTH.x, BOOTH.z, BOOTH.w, BOOTH.d, 0, BOOTH.h), ...STACKS.map(({ x, z }) => boxSolid(x, z, 1.4, 1.1, 0, 2.6))]

/** Where the neighbours are when somebody is down here: one behind the records, and the others in front of them once it is on. */
const SPOTS = [{ x: 0, y: STAGE, z: -5.1 }, { x: -1.8, y: 0, z: -1.6 }, { x: 1.9, y: 0, z: -0.8 }]
export const clubGuests = (village: Village): { who: Who; x: number; y: number; z: number; dances: boolean }[] =>
  // The cowgirl plays the records. Nobody asked her to, and nobody has asked her to stop.
  [...neighbours(village.me.kind)].reverse().map((who, index) => ({ who, ...SPOTS[index], dances: village.club.on }))

export const inHouse = (place: Place): place is 'home' | `at:${Who}` => place !== 'out' && place !== 'club'
