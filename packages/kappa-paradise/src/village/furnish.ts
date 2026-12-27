import { furnishingOf, itemOf, sortOf, type ItemId } from './catalogue'
import { give, roomFor } from './pockets'
import type { Cue, Pose, Thing, Village } from './state'
import { freeAt, middleOf, quarterOf, solidAt, tilesOf } from './where'

/**
 * Putting things down, picking them up, and being on them.
 *
 * A thing faces whoever put it down, because that is the way round you would
 * have set a chair you were looking at. Sitting moves you onto it and remembers
 * where you stood, so getting up does not leave you inside a table.
 */
export function place(village: Village, x: number, z: number, item: ItemId): Cue[] {
  if (itemOf(item)?.kind !== 'thing') return [{ type: 'no', why: 'That cannot be put down.' }]
  const { me } = village
  const thing: Thing = { id: village.next, item, place: me.place, x, z, turn: (quarterOf(me.face) + 2) % 4 }
  const mine = { x: Math.floor(me.x), z: Math.floor(me.z) }
  for (const tile of tilesOf(thing)) {
    if (!freeAt(village, me.place, tile.x, tile.z) || (tile.x === mine.x && tile.z === mine.z)) return [{ type: 'no', why: 'There is no room for that here.' }]
  }
  village.next += 1
  village.things.push(thing)
  return [{ type: 'placed', id: thing.id }]
}

export function pickUp(village: Village, thing: Thing): Cue[] {
  if (thing.fixed) return [{ type: 'no', why: 'That is not yours to take.' }]
  if (!roomFor(village, thing.item)) return [{ type: 'no', why: 'Your pockets are full.' }]
  give(village, thing.item)
  village.things = village.things.filter((other) => other !== thing)
  const at = middleOf(thing)
  return [{ type: 'picked', what: 'thing', x: at.x, z: at.z }]
}

/** Sits or lies on a thing made for it. */
export function rest(village: Village, thing: Thing): Cue[] {
  const kind = furnishingOf(sortOf(thing.item))
  const use = kind?.use
  if (use !== 'seat' && use !== 'bed') return []
  const { me } = village
  const at = middleOf(thing)
  if (me.pose === 'up') me.back = { x: me.x, z: me.z }
  me.pose = use === 'seat' ? 'sit' : 'lie'
  me.on = thing.id
  me.x = at.x
  me.z = at.z
  // Somebody lying down lies across the way they face, and a bed is longer than it is wide: a quarter turn puts the head on the pillow.
  me.face = ((thing.turn + (use === 'bed' && !kind?.flat ? 1 : 0)) * Math.PI) / 2
  return [{ type: 'pose', pose: me.pose }]
}

/** Sits, lies down or dances where they stand. Asking for what they are already doing stops it. */
export function settle(village: Village, pose: Exclude<Pose, 'up'>): Cue[] {
  const { me } = village
  if (me.pose === pose && me.on === null) return getUp(village)
  if (me.on !== null) getUp(village)
  me.pose = pose
  return [{ type: 'pose', pose }]
}

export function getUp(village: Village): Cue[] {
  const { me } = village
  if (me.pose === 'up') return []
  // Back to where they came from, unless somebody has since put a wardrobe there.
  if (me.on !== null && me.back && !solidAt(village, me.place, Math.floor(me.back.x), Math.floor(me.back.z))) {
    me.x = me.back.x
    me.z = me.back.z
  }
  me.pose = 'up'
  me.on = null
  me.back = null
  stepClear(village)
  return [{ type: 'pose', pose: 'up' }]
}

/** Out of whatever they are standing in, to the nearest tile that can be stood on. */
export function stepClear(village: Village): void {
  const { me } = village
  const [x, z] = [Math.floor(me.x), Math.floor(me.z)]
  if (!solidAt(village, me.place, x, z)) return
  for (let reach = 1; reach < 6; reach += 1) {
    let best: { x: number; z: number; far: number } | null = null
    for (let dz = -reach; dz <= reach; dz += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== reach || solidAt(village, me.place, x + dx, z + dz)) continue
        // South first: that is the side a seat is got off, and the side the camera is on.
        const far = dx * dx + dz * dz - dz * 0.1
        if (!best || far < best.far) best = { x: x + dx + 0.5, z: z + dz + 0.5, far }
      }
    }
    if (best) {
      me.x = best.x
      me.z = best.z
      return
    }
  }
}
