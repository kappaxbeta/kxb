import { t } from '../german'
import {
  aim, BOARD, BOOTH, clubGuests, fits, floorAt, growth, isTreat, kindOf, MAILBOX, neighbours, nextStage, plantable, PLANTS, restOn, ripe, ROBOT, shapeNear, sortOf, SWITCH, thingsIn, THINGS, TREATS, unread, VENDOR,
  type Item, type Person, type Place, type Plant, type Rest, type Shape, type Solid, type Thing, type Village, type Who,
} from '../village'
import type { Frame } from '../scene'

/** What can be done from where somebody stands, the most likely first. */
export type Deed =
  | { does: 'talk'; label: string; who: Who }
  | { does: 'dare'; label: string; id: string }
  | { does: 'shop' | 'mail' | 'build' | 'robot' | 'eat' | 'turn' | 'up'; label: string }
  | { does: 'club'; label: string; track: boolean }
  | { does: 'plant'; label: string; kind: string; x: number; z: number }
  | { does: 'put'; label: string; kind: string; x: number; z: number }
  | { does: 'pick' | 'dig'; label: string; plant: Plant }
  | { does: 'rest'; label: string; rest: Rest }
  | { does: 'lift'; label: string; thing: Thing }
  | { does: 'shape'; label: string; shape: Shape }

export interface Standing {
  village: Village
  place: Place
  /** In somebody else's village, where nothing is theirs to change. */
  guest: boolean
  me: { x: number; y: number; z: number; face: number }
  hand: Item | null
  turn: number
  rest: Rest | null
  people: readonly Person[]
  /** Other players in the same place. */
  guests: readonly { id: string; name: string; x: number; z: number }[]
  solids: readonly Solid[]
  now: number
}
const at = (me: { x: number; z: number }, spot: { x: number; z: number }, side: number) => Math.abs(me.x - spot.x) < side && me.z > spot.z && me.z < spot.z + 1.7
export const VISIT = { x: 1.6, z: 1.4 }
const ahead = (me: Standing['me'], far: number) => ({ x: me.x + Math.sin(me.face) * far, z: me.z + Math.cos(me.face) * far })

/** Where a seed would go: the middle of the tile in front. */
const tile = (me: Standing['me']) => {
  const spot = ahead(me, 0.95)
  return { x: Math.round(spot.x), z: Math.round(spot.z) }
}

function nearThing({ village, place, me }: Standing): Thing | undefined {
  const spot = ahead(me, 0.6)
  const away = (thing: Thing) => {
    const kind = THINGS[thing.kind]
    const [w, d] = thing.turn % 2 === 0 ? [kind.w, kind.d] : [kind.d, kind.w]
    return Math.hypot(Math.max(0, Math.abs(spot.x - thing.x) - w / 2), Math.max(0, Math.abs(spot.z - thing.z) - d / 2))
  }
  return thingsIn(village, place)
    .filter((one) => Math.abs(one.y - me.y) < 2.5 && away(one) < 0.4)
    // What stands on a rug is meant before the rug.
    .sort((a, b) => Number(THINGS[b.kind].h > 0) - Number(THINGS[a.kind].h > 0) || away(a) - away(b))[0]
}
const nearPlant = ({ village, place, me }: Standing): Plant | undefined => {
  if (place !== 'out') return undefined
  const spot = ahead(me, 0.7)
  const away = (one: Plant) => Math.hypot(one.x - spot.x, one.z - spot.z)
  return village.plants.filter((one) => away(one) < 0.85).sort((a, b) => away(a) - away(b))[0]
}

export function deedsAt(standing: Standing): Deed[] {
  const { village, place, guest, me, hand, turn, rest, people, solids, now } = standing
  if (rest) return [{ does: 'up', label: t('GET UP') }]
  const deeds: Deed[] = []
  const own = !guest && (place === 'out' || place === 'home')
  if (place === 'out') {
    // Whoever stands at a counter wants the counter, whoever else is standing there.
    if (own && Math.abs(me.x - VENDOR.x) < 1.6 && me.z > VENDOR.z && me.z < VENDOR.z + 2.2) deeds.push({ does: 'shop', label: t('SHOP') })
    if (own && at(me, MAILBOX, 0.9)) deeds.push({ does: 'mail', label: unread(village) > 0 ? t('MAIL ({n} NEW)', { n: unread(village) }) : t('MAIL') })
    if (own && at(me, ROBOT, 0.95)) deeds.push({ does: 'robot', label: t('TALK TO THE PARKING METER') })
    if (own && at(me, BOARD, 1.1)) deeds.push({ does: 'build', label: nextStage(village) ? t('BUILD YOUR HOUSE') : t('YOUR HOUSE') })
    const near = people.filter((one) => Math.hypot(one.x - me.x, one.z - me.z) < 1.7).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]
    if (near) deeds.push({ does: 'talk', label: t('TALK'), who: near.who })
  } else if (place === 'club') {
    if (Math.abs(me.x - SWITCH.x) < 0.95 && me.z < SWITCH.z + 2) deeds.push({ does: 'club', label: village.club.on ? t('LIGHTS OFF') : t('LIGHTS ON'), track: false })
    else if (village.club.on && Math.abs(me.x - BOOTH.x) < 1.6 && me.z < BOOTH.z + 2) deeds.push({ does: 'club', label: t('NEXT RECORD'), track: true })
    const near = clubGuests(village).find((one) => Math.hypot(one.x - me.x, one.z - me.z) < 1.5)
    if (near) deeds.push({ does: 'talk', label: t('TALK'), who: near.who })
  } else if (place !== 'home') {
    const host = neighbours(village.me.kind).find((who) => place === `at:${who}`)
    if (host && Math.hypot(VISIT.x - me.x, VISIT.z - me.z) < 1.9) deeds.push({ does: 'talk', label: t('TALK'), who: host })
  }
  const rival = standing.guests.find((one) => Math.hypot(one.x - me.x, one.z - me.z) < 1.7)
  if (rival) deeds.push({ does: 'dare', label: t('FIGHT {name}', { name: rival.name.toUpperCase() }), id: rival.id })
  if (hand && own) {
    const kind = kindOf(hand)
    const sort = sortOf(hand)
    if (sort === 'seed') {
      const { x, z } = tile(me)
      if (place === 'out' && me.y < 0.3 && plantable(village, kind, x, z)) deeds.unshift({ does: 'plant', label: t('PLANT'), kind, x, z })
    } else if (sort === 'thing') {
      const { x, z } = aim(kind, turn, me)
      if (fits(village, place, solids, kind, turn, x, z, me.y) !== null) deeds.unshift({ does: 'put', label: t('PUT DOWN'), kind, x, z })
      deeds.push({ does: 'turn', label: t('TURN') })
      return deeds
    }
  }
  if (hand && sortOf(hand) === 'fruit') deeds.unshift({ does: 'eat', label: t('EAT') })
  const treat = hand && kindOf(hand)
  if (treat && isTreat(treat)) deeds.unshift({ does: 'eat', label: t.any(TREATS[treat].verb) })
  const plant = own ? nearPlant(standing) : undefined
  if (plant) {
    const { tree } = PLANTS[plant.kind]
    if (ripe(plant, now)) deeds.push({ does: 'pick', label: tree ? t('SHAKE') : t('PICK'), plant })
    deeds.push({ does: 'dig', label: growth(plant, now) < 1 ? t('DIG UP ({n}% GROWN)', { n: Math.floor(growth(plant, now) * 100) }) : t('DIG UP'), plant })
  }
  const thing = nearThing(standing)
  if (thing) {
    const seat = restOn(thing, me, people.flatMap((one) => one.rest ?? []))
    if (seat) deeds.push({ does: 'rest', label: seat.pose === 'sit' ? t('SIT') : t('LIE DOWN'), rest: seat })
    if (own) deeds.push({ does: 'lift', label: t('PICK UP'), thing })
  }
  const shape = own ? shapeNear(village, place, me) : undefined
  if (shape) deeds.push({ does: 'shape', label: shape.group ? t('MOVE SCULPTURE') : t('SHAPE IT'), shape })
  return deeds
}

/** The see-through version of what is in hand, where it would go. */
export function ghostOf({ village, place, me, hand, turn, rest, solids }: Standing): Frame['ghost'] {
  if (!hand || rest || (place !== 'out' && place !== 'home')) return null
  const [sort, name] = [sortOf(hand), kindOf(hand)]
  if (sort === 'thing') {
    const { x, z } = aim(name, turn, me)
    const level = fits(village, place, solids, name, turn, x, z, me.y)
    return { kind: 'thing', name, x, z, y: level ?? floorAt(village, place, solids, x, z, me.y + 0.7) ?? me.y, turn, fits: level !== null }
  }
  if (sort !== 'seed' || place !== 'out') return null
  const { x, z } = tile(me)
  return { kind: 'seed', name, x, y: 0, z, turn: 0, fits: plantable(village, name, x, z) }
}
