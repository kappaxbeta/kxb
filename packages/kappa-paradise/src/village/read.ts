import { itemOf } from './catalogue'
import { inside, landOf, ROOM } from './land'
import { COLOURS } from './cast'
import { CRITTERS, POCKETS, STACK, VERSION, type Critter, type PlaceId, type Pose, type Slot, type Village } from './state'

/**
 * A saved village, checked before it is believed.
 *
 * What comes back from a save is `unknown`: it may be older than this code, or
 * have been edited by somebody curious. Anything that does not make sense is
 * dropped rather than refused - a bench off the edge of the map is a lost
 * bench, not a lost village - and only a save with no village in it at all
 * comes back as nothing.
 */
const PLACES: readonly PlaceId[] = ['village', 'home', 'west', 'east']
/** The ones somebody can be found in on coming back. Nobody is found still dancing. */
const POSES: readonly Pose[] = ['up', 'sit', 'lie']

const number = (value: unknown, low: number, high: number, otherwise: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : otherwise
const whole = (value: unknown, low: number, high: number, otherwise: number): number => Math.floor(number(value, low, high, otherwise))
const record = (value: unknown): Record<string, unknown> | null => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null)
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

export function readVillage(raw: unknown): Village | null {
  const from = record(raw)
  const me = record(from?.me)
  if (!from || !me || from.v !== VERSION || typeof from.seed !== 'number' || !CRITTERS.includes(me.kind as Critter)) return null
  const seed = whole(from.seed, 0, 2 ** 31, 0)
  const land = landOf(seed)
  const place = PLACES.includes(me.place as PlaceId) ? (me.place as PlaceId) : 'village'
  const here = place === 'village' ? land : ROOM

  const pockets: (Slot | null)[] = list(from.pockets)
    .slice(0, POCKETS)
    .map((slot) => {
      const one = record(slot)
      return one && typeof one.item === 'string' && itemOf(one.item) ? { item: one.item, count: whole(one.count, 1, STACK, 1) } : null
    })
  while (pockets.length < POCKETS) pockets.push(null)

  let next = 1
  const seen = new Set<string>()
  const village: Village = {
    v: VERSION,
    seed,
    clock: number(from.clock, 0, Number.MAX_SAFE_INTEGER, 0),
    me: {
      kind: me.kind as Critter,
      colour: typeof me.colour === 'string' && COLOURS[me.kind as Critter].includes(me.colour) ? me.colour : '',
      place,
      x: number(me.x, 0.3, here.wide - 0.3, here.spawn.x),
      z: number(me.z, 0.3, here.deep - 0.3, here.spawn.z),
      face: number(me.face, -7, 7, 0),
      // Nobody is found sitting on a chair that may not be there any more.
      pose: POSES.includes(me.pose as Pose) && me.on === null ? (me.pose as Pose) : 'up',
      on: null,
      back: null,
    },
    shells: whole(from.shells, 0, 9_999_999, 0),
    pockets,
    hand: null,
    plants: [],
    things: [],
    next: 1,
    gifts: {},
  }
  village.hand = typeof from.hand === 'number' && pockets[from.hand] ? from.hand : null

  for (const entry of list(from.plants).slice(0, 2000)) {
    const one = record(entry)
    const kind = one && typeof one.item === 'string' ? itemOf(one.item)?.kind : undefined
    if (!one || (kind !== 'seed' && kind !== 'tree')) continue
    const [x, z] = [whole(one.x, -1, 999, -1), whole(one.z, -1, 999, -1)]
    if (!inside(land, x, z) || seen.has(`${x},${z}`)) continue
    seen.add(`${x},${z}`)
    const id = whole(one.id, 1, Number.MAX_SAFE_INTEGER, next)
    next = Math.max(next, id + 1)
    village.plants.push({ id, item: one.item as string, x, z, age: number(one.age, 0, 1e12, 0), fruit: whole(one.fruit, 0, 3, 0), wait: number(one.wait, 0, 1e6, 0) })
  }
  for (const entry of list(from.things).slice(0, 2000)) {
    const one = record(entry)
    if (!one || typeof one.item !== 'string' || itemOf(one.item)?.kind !== 'thing' || !PLACES.includes(one.place as PlaceId)) continue
    const room = one.place === 'village' ? land : ROOM
    const [x, z] = [whole(one.x, -1, 999, -1), whole(one.z, -1, 999, -1)]
    if (!inside(room, x, z)) continue
    const id = whole(one.id, 1, Number.MAX_SAFE_INTEGER, next)
    next = Math.max(next, id + 1)
    village.things.push({ id, item: one.item, place: one.place as PlaceId, x, z, turn: whole(one.turn, 0, 3, 0), ...(one.fixed === true ? { fixed: true } : {}) })
  }
  village.next = Math.max(next, whole(from.next, 1, Number.MAX_SAFE_INTEGER, 1))
  const gifts = record(from.gifts)
  for (const who of ['west', 'east'] as const) if (gifts && typeof gifts[who] === 'number') village.gifts[who] = gifts[who] as number
  return village
}

/** What is written, and what is read back: the village and when it was last lived in. */
export interface Kept {
  game: 'kappa-paradise'
  /** Milliseconds since 1970 when this was written, for working out how long nobody was there. */
  at: number
  village: Village
}

export const keep = (village: Village, at: number): Kept => ({ game: 'kappa-paradise', at, village })

export function readKept(raw: unknown): { village: Village; at: number } | null {
  const from = record(raw)
  const village = readVillage(from?.village)
  return village ? { village, at: number(from?.at, 0, Number.MAX_SAFE_INTEGER, 0) } : null
}
