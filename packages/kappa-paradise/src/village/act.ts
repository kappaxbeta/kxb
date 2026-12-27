import { furnishingOf, itemOf, sortOf } from './catalogue'
import { getUp, pickUp, place, rest } from './furnish'
import { dig, grown, isTree, plant, shake } from './garden'
import { held, spend } from './pockets'
import type { Cue, Me, Village } from './state'
import { freed } from './walk'
import { freeAt, groundAt, plantAt, thingAt } from './where'

/**
 * The one button, and the smaller one next to it.
 *
 * What it does is decided by what is on the tile in front of you and what is
 * in your hand, in that order: a tree in the way is shaken before the seed you
 * happen to hold is considered, because the seed could not go there anyway.
 * `offerOf` says what would happen so the button can say it first; `act` and
 * `take` then do exactly that.
 */
export type Verb = 'stand' | 'sit' | 'lie' | 'shake' | 'plant' | 'place' | 'take'
export interface Offer {
  main: { verb: Verb; label: string } | null
  /** Picking up, when the big button is busy doing something else to the same tile. */
  other: { verb: 'take'; label: string } | null
  tile: { x: number; z: number }
}

const REACH = 0.8
/**
 * The tile in front of somebody: the one a short reach ahead lands in.
 *
 * Never their own. A reach is shorter than a tile, so from the back of a tile
 * it lands in the same one - and then the button offered to put a lantern down
 * on the very tile they stood on, and nothing happened when it was pressed.
 * From there the next tile along the way they face is the one meant.
 */
export function aheadOf(me: Pick<Me, 'x' | 'z' | 'face'>): { x: number; z: number } {
  const [sin, cos] = [Math.sin(me.face), Math.cos(me.face)]
  const own = { x: Math.floor(me.x), z: Math.floor(me.z) }
  const tile = { x: Math.floor(me.x + sin * REACH), z: Math.floor(me.z + cos * REACH) }
  if (tile.x !== own.x || tile.z !== own.z) return tile
  return Math.abs(sin) > Math.abs(cos) ? { x: own.x + Math.sign(sin), z: own.z } : { x: own.x, z: own.z + Math.sign(cos) }
}

export function offerOf(village: Village): Offer {
  const { me } = village
  const tile = aheadOf(me)
  if (me.pose !== 'up') return { main: { verb: 'stand', label: me.pose === 'dance' ? 'Stop' : 'Get up' }, other: null, tile }
  const thing = thingAt(village, me.place, tile.x, tile.z)
  const growing = plantAt(village, me.place, tile.x, tile.z)
  const hand = held(village)
  const kind = hand ? itemOf(hand.item)?.kind : undefined

  let main: Offer['main'] = null
  let other: Offer['other'] = null
  if (thing) {
    const use = furnishingOf(sortOf(thing.item))?.use
    if (use === 'seat') main = { verb: 'sit', label: 'Sit' }
    else if (use === 'bed') main = { verb: 'lie', label: 'Lie down' }
    if (!thing.fixed) other = { verb: 'take', label: 'Pick up' }
  } else if (growing) {
    if (growing.fruit > 0) main = { verb: 'shake', label: 'Shake' }
    other = { verb: 'take', label: isTree(growing) ? 'Dig up' : grown(growing) ? 'Pick' : 'Dig up' }
  } else if (hand && freeAt(village, me.place, tile.x, tile.z)) {
    // Only where it would take: a button that says Plant on a path and then refuses is a button that lies.
    if (kind === 'seed' || kind === 'tree') main = groundAt(village, me.place, tile.x, tile.z) === 'grass' ? { verb: 'plant', label: 'Plant' } : null
    else if (kind === 'thing') main = { verb: 'place', label: 'Put down' }
  }
  // With nothing better to do to it, picking it up is what the big button is for.
  if (!main && other) return { main: other, other: null, tile }
  return { main, other, tile }
}

export function act(village: Village, verb: Verb | undefined = offerOf(village).main?.verb): Cue[] {
  const { me } = village
  const tile = aheadOf(me)
  const thing = thingAt(village, me.place, tile.x, tile.z)
  const growing = plantAt(village, me.place, tile.x, tile.z)
  const hand = held(village)
  switch (verb) {
    case 'stand':
      return getUp(village)
    case 'sit':
    case 'lie':
      return thing ? rest(village, thing) : []
    case 'shake':
      return growing ? shake(village, growing) : []
    case 'take':
      return thing ? pickUp(village, thing) : growing ? dig(village, growing) : []
    case 'plant':
    case 'place': {
      if (!hand || village.hand === null) return []
      const cues = verb === 'plant' ? plant(village, tile.x, tile.z, hand.item) : place(village, tile.x, tile.z, hand.item)
      if (!cues.some((cue) => cue.type === 'planted' || cue.type === 'placed')) return cues
      spend(village, village.hand)
      // It may have gone down against their toes. A step back, so they are not standing in it.
      Object.assign(me, freed(village, me.place, me))
      return cues
    }
    default:
      return []
  }
}
