import { describe, expect, test } from 'bun:test'
import {
  act, aheadOf, begin, buy, catchUp, DAY, FLOWER_GROWN, FRUIT_EVERY, getUp, greet, grown, hits, hold, keep, landOf, offerOf, readKept, ROOM, sell, settle, solidAt, step, TREE_GROWN, walk,
  type Village,
} from '.'

/** Walks as a thumb would: pushes one way for a while, in frames. */
function push(village: Village, x: number, z: number, seconds: number) {
  const cues = []
  for (let t = 0; t < seconds; t += 1 / 30) cues.push(...walk(village, x, z, 1 / 30))
  return cues
}

/** Stands them on a tile, looking at the one north of it. */
function stand(village: Village, x: number, z: number) {
  Object.assign(village.me, { x: x + 0.5, z: z + 0.5, face: Math.PI, pose: 'up', on: null })
}

/** A piece of open grass with open grass north of it. */
function lawn(village: Village): { x: number; z: number } {
  const land = landOf(village.seed)
  for (let z = 4; z < 24; z += 1) {
    for (let x = 4; x < 36; x += 1) {
      const free = (tx: number, tz: number) => land.ground[tz * land.wide + tx] === 'grass' && !solidAt(village, 'village', tx, tz) && !village.plants.some((plant) => plant.x === tx && plant.z === tz)
      if (free(x, z) && free(x, z - 1) && free(x + 1, z - 1) && free(x, z - 2)) return { x, z }
    }
  }
  throw new Error('no lawn')
}

const fresh = (seed = 7) => begin(seed, 'kappa', '')
const pocket = (village: Village, item: string) => village.pockets.findIndex((slot) => slot?.item === item)

describe('the village', () => {
  test('every number grows a land you can get round: all three doors and the stall from the first step', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const village = fresh(seed * 7919)
      const land = landOf(village.seed)
      const reached = new Set<number>()
      const queue = [[Math.floor(land.spawn.x), Math.floor(land.spawn.z)]]
      while (queue.length) {
        const [x, z] = queue.pop()!
        if (reached.has(z * land.wide + x) || solidAt(village, 'village', x, z)) continue
        reached.add(z * land.wide + x)
        queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1])
      }
      for (const plot of land.plots) expect(reached.has(plot.door.z * land.wide + plot.door.x)).toBe(true)
      expect(reached.has(Math.floor(land.counter.z + 1) * land.wide + Math.floor(land.counter.x))).toBe(true)
      // And both banks of the river.
      expect(reached.has(15 * land.wide + 5) && reached.has(15 * land.wide + 34)).toBe(true)
    }
  })

  test('#houses a door is walked into, the mat walks you out, and the garden is as it was', () => {
    const village = fresh()
    const before = JSON.stringify(village.plants)
    for (const plot of landOf(village.seed).plots) {
      stand(village, plot.door.x, plot.door.z)
      expect(push(village, 0, -1, 1).some((cue) => cue.type === 'door' && cue.into === plot.id)).toBe(true)
      expect(village.me.place).toBe(plot.id)
      // Up the room and back, and not through its walls.
      push(village, 0, -1, 4)
      expect(village.me.z).toBeGreaterThan(0.2)
      push(village, 1, 0, 4)
      expect(village.me.x).toBeLessThan(ROOM.wide - 0.2)
      Object.assign(village.me, { x: ROOM.spawn.x, z: ROOM.spawn.z })
      expect(push(village, 0, 1, 1).some((cue) => cue.type === 'door' && cue.into === 'village')).toBe(true)
      expect(village.me.place).toBe('village')
      expect(hits(village, 'village', village.me.x, village.me.z)).toBe(false)
    }
    expect(JSON.stringify(village.plants)).toBe(before)
  })

  test('#garden a seed is a flower in a minute, a sapling is a tree with fruit, and the fruit comes back', () => {
    const village = fresh()
    const spot = lawn(village)
    stand(village, spot.x, spot.z)
    hold(village, pocket(village, 'seed:tulip'))
    expect(offerOf(village).main?.verb).toBe('plant')
    expect(act(village)[0].type).toBe('planted')
    const flower = village.plants.at(-1)!
    expect(village.pockets[pocket(village, 'seed:tulip')]?.count).toBe(2)
    expect(grown(flower)).toBe(false)
    step(village, FLOWER_GROWN)
    expect(grown(flower)).toBe(true)
    // In bloom it is picked, and is in a pocket again.
    expect(offerOf(village).main).toEqual({ verb: 'take', label: 'Pick' })
    act(village)
    expect(village.plants.includes(flower)).toBe(false)
    expect(village.pockets[pocket(village, 'seed:tulip')]?.count).toBe(3)

    hold(village, pocket(village, 'tree:apple'))
    expect(act(village)[0].type).toBe('planted')
    const tree = village.plants.at(-1)!
    // A tree cannot be walked through, and nothing can be planted on it.
    expect(solidAt(village, 'village', tree.x, tree.z)).toBe(true)
    step(village, TREE_GROWN - 1)
    expect(tree.fruit).toBe(0)
    step(village, 1)
    expect(tree.fruit).toBe(3)
    expect(offerOf(village).main?.verb).toBe('shake')
    expect(act(village)).toEqual([{ type: 'shook', id: tree.id, fruit: 3 }])
    expect(village.pockets[pocket(village, 'fruit:apple')]?.count).toBe(3)
    expect(tree.fruit).toBe(0)
    step(village, FRUIT_EVERY - 1)
    expect(tree.fruit).toBe(0)
    step(village, 1)
    expect(tree.fruit).toBe(3)
  })

  test('#garden nothing is planted on a path, in water or indoors', () => {
    const village = fresh()
    const land = landOf(village.seed)
    hold(village, pocket(village, 'seed:daisy'))
    stand(village, 10, 16)
    expect(land.ground[15 * land.wide + 10]).toBe('path')
    // The button does not offer what would be refused, and asking anyway is refused.
    expect(offerOf(village).main).toBe(null)
    expect(act(village, 'plant')[0]).toEqual({ type: 'no', why: 'That wants grass under it.' })
    Object.assign(village.me, { place: 'home', x: 1.5, z: 4.5, face: Math.PI })
    expect(offerOf(village).main).toBe(null)
  })

  test('#decorate a thing is put down facing you, takes its tiles, and comes back into the pocket', () => {
    const village = fresh()
    village.shells = 1000
    expect(buy(village, 'thing:couch')[0]).toEqual({ type: 'trade', bought: true })
    expect(village.shells).toBe(780)
    const spot = lawn(village)
    stand(village, spot.x, spot.z)
    hold(village, pocket(village, 'thing:couch'))
    expect(offerOf(village).main).toEqual({ verb: 'place', label: 'Put down' })
    expect(act(village)[0].type).toBe('placed')
    const couch = village.things.at(-1)!
    // Looking north at it, so it looks south at you, and its second half is to your right.
    expect(couch.turn).toBe(0)
    expect(solidAt(village, 'village', spot.x, spot.z - 1) && solidAt(village, 'village', spot.x + 1, spot.z - 1)).toBe(true)
    expect(pocket(village, 'thing:couch')).toBe(-1)
    // Walking at it gets nowhere.
    push(village, 0, -1, 1)
    expect(village.me.z).toBeGreaterThan(spot.z + 0.2)
    expect(offerOf(village)).toMatchObject({ main: { verb: 'sit' }, other: { verb: 'take', label: 'Pick up' } })
    expect(act(village, 'take')[0].type).toBe('picked')
    expect(village.things.includes(couch)).toBe(false)
    expect(pocket(village, 'thing:couch')).toBeGreaterThan(-1)
    // Turned the other way when put down from the other side.
    Object.assign(village.me, { x: spot.x + 0.5, z: spot.z - 1.5, face: 0 })
    hold(village, pocket(village, 'thing:couch'))
    act(village)
    expect(village.things.at(-1)!.turn).toBe(2)
  })

  test('#decorate the tile in front of you is never the one you are standing on', () => {
    const village = fresh()
    const spot = lawn(village)
    for (const [face, dx, dz] of [[Math.PI, 0, -1], [0, 0, 1], [Math.PI / 2, 1, 0], [-Math.PI / 2, -1, 0]] as const) {
      // In every corner of the tile, the far ones included.
      for (const x of [0.05, 0.5, 0.95]) {
        for (const z of [0.05, 0.5, 0.95]) {
          expect(aheadOf({ x: spot.x + x, z: spot.z + z, face })).toEqual({ x: spot.x + dx, z: spot.z + dz })
        }
      }
    }
    // Which is what made a lantern offered and then refused, from the back of a tile.
    Object.assign(village.me, { x: spot.x + 0.5, z: spot.z + 0.95, face: Math.PI, pose: 'up', on: null })
    hold(village, pocket(village, 'thing:lantern'))
    expect(offerOf(village).main?.verb).toBe('place')
    expect(act(village)[0].type).toBe('placed')
    expect(village.things.at(-1)).toMatchObject({ x: spot.x, z: spot.z - 1 })
  })

  test('#decorate what is put down or planted against your toes does not pin you there', () => {
    for (const item of ['thing:lantern', 'tree:apple']) {
      const village = fresh()
      const spot = lawn(village)
      // Standing with a shoulder over the next tile, which is where it will go.
      Object.assign(village.me, { x: spot.x + 0.5, z: spot.z + 0.1, face: Math.PI, pose: 'up', on: null })
      hold(village, pocket(village, item))
      expect(['placed', 'planted']).toContain(act(village)[0].type)
      expect(solidAt(village, 'village', spot.x, spot.z - 1)).toBe(true)
      expect(hits(village, 'village', village.me.x, village.me.z)).toBe(false)
      const stood = village.me.x
      push(village, 1, 0, 0.5)
      expect(village.me.x).toBeGreaterThan(stood + 1)
    }
  })

  test('#decorate a neighbour keeps their furniture, and a doorway stays a doorway', () => {
    const village = fresh()
    const theirs = village.things.find((thing) => thing.place === 'west' && thing.item === 'thing:couch')!
    Object.assign(village.me, { place: 'west', x: theirs.x + 0.5, z: theirs.z + 1.5, face: Math.PI })
    expect(offerOf(village)).toMatchObject({ main: { verb: 'sit' }, other: null })
    expect(act(village, 'take')[0]).toEqual({ type: 'no', why: 'That is not yours to take.' })
    const door = landOf(village.seed).plots[0].door
    Object.assign(village.me, { place: 'village', x: door.x + 0.5, z: door.z + 1.5, face: Math.PI })
    hold(village, pocket(village, 'thing:lantern'))
    expect(offerOf(village).main).toBe(null)
  })

  test('#rest sitting and lying, on the ground and on what is made for it, and getting up again', () => {
    const village = fresh()
    const bench = village.things.find((thing) => thing.item === 'thing:bench')!
    stand(village, bench.x, bench.z + 1)
    const stood = { x: village.me.x, z: village.me.z }
    expect(offerOf(village).main).toEqual({ verb: 'sit', label: 'Sit' })
    expect(act(village)).toEqual([{ type: 'pose', pose: 'sit' }])
    expect(village.me).toMatchObject({ pose: 'sit', on: bench.id, x: bench.x + 0.5, z: bench.z + 0.5, face: 0 })
    // Seated, the stick does nothing and the button gets you up, back to where you stood.
    expect(walk(village, 1, 0, 0.5)).toEqual([])
    expect(village.me.x).toBe(bench.x + 0.5)
    expect(offerOf(village).main?.verb).toBe('stand')
    act(village)
    expect(village.me).toMatchObject({ pose: 'up', on: null, ...stood })

    const bed = village.things.find((thing) => thing.place === 'home' && thing.item === 'thing:bed')!
    Object.assign(village.me, { place: 'home', x: bed.x + 0.5, z: bed.z + 1.5, face: Math.PI })
    expect(offerOf(village).main).toEqual({ verb: 'lie', label: 'Lie down' })
    act(village)
    expect(village.me).toMatchObject({ pose: 'lie', on: bed.id })
    getUp(village)
    expect(hits(village, 'home', village.me.x, village.me.z)).toBe(false)

    expect(settle(village, 'sit')).toEqual([{ type: 'pose', pose: 'sit' }])
    expect(settle(village, 'lie')).toEqual([{ type: 'pose', pose: 'lie' }])
    expect(village.me).toMatchObject({ pose: 'lie', on: null })
    // Asking for the same again is getting up.
    expect(settle(village, 'lie')).toEqual([{ type: 'pose', pose: 'up' }])
  })

  test('#dance dancing is started and stopped by asking, stopped by walking off, and never saved', () => {
    const village = fresh()
    expect(settle(village, 'dance')).toEqual([{ type: 'pose', pose: 'dance' }])
    expect(village.me.pose).toBe('dance')
    expect(offerOf(village).main).toEqual({ verb: 'stand', label: 'Stop' })
    // Nobody dances across the village: the stick does nothing until they stop.
    const stood = { x: village.me.x, z: village.me.z }
    walk(village, 1, 0, 0.5)
    expect(village.me).toMatchObject(stood)
    expect(readKept(JSON.parse(JSON.stringify(keep(village, 1))))!.village.me.pose).toBe('up')
    expect(settle(village, 'dance')).toEqual([{ type: 'pose', pose: 'up' }])
    // Straight from a seat into a dance, and off the seat to do it.
    const bench = village.things.find((thing) => thing.item === 'thing:bench')!
    stand(village, bench.x, bench.z + 1)
    act(village)
    expect(village.me.on).toBe(bench.id)
    settle(village, 'dance')
    expect(village.me).toMatchObject({ pose: 'dance', on: null })
    expect(hits(village, 'village', village.me.x, village.me.z)).toBe(false)
  })

  test('#saved a village comes back the same, and the garden has grown while nobody was there', () => {
    const village = fresh(31337)
    const spot = lawn(village)
    stand(village, spot.x, spot.z)
    hold(village, pocket(village, 'tree:apple'))
    act(village)
    hold(village, pocket(village, 'thing:lantern'))
    stand(village, spot.x, spot.z + 1)
    act(village)
    step(village, 20)
    sell(village, pocket(village, 'seed:daisy'), 1)

    const written = JSON.parse(JSON.stringify(keep(village, 1_000_000)))
    const back = readKept(written)!
    expect(back.at).toBe(1_000_000)
    expect(back.village).toEqual(village)

    const hour = back.village.clock
    catchUp(back.village, 60 * 60)
    const tree = back.village.plants.at(-1)!
    expect(tree.item).toBe('tree:apple')
    expect(tree.fruit).toBe(3)
    // The garden got the hour; the clock on the wall did not.
    expect(back.village.clock).toBe(hour)
    // And a year away is not a year of growing.
    catchUp(back.village, 365 * 24 * 60 * 60)
    expect(tree.age).toBeLessThan(4 * 24 * 60 * 60)
  })

  test('#saved a save that makes no sense loses its nonsense and not the village', () => {
    const village = fresh()
    const raw = JSON.parse(JSON.stringify(keep(village, 5)))
    raw.village.things.push({ id: 9999, item: 'thing:throne', place: 'village', x: 5, z: 5, turn: 0 }, { id: 9998, item: 'thing:bench', place: 'village', x: 900, z: 5, turn: 0 })
    raw.village.plants.push({ id: 1, item: 'fruit:apple', x: 5, z: 5 })
    raw.village.pockets[0] = { item: 'gold', count: 1e9 }
    raw.village.me.x = 'north'
    raw.village.shells = -40
    const back = readKept(raw)!.village
    expect(back.things.length).toBe(village.things.length)
    expect(back.plants.length).toBe(village.plants.length)
    expect(back.pockets[0]).toBe(null)
    expect(back.shells).toBe(0)
    expect(back.me.x).toBe(landOf(village.seed).spawn.x)
    expect(readKept({ village: { v: 99 } })).toBe(null)
    expect(readKept('hello')).toBe(null)
  })

  test('the stall buys what grows, and a neighbour gives one present a day', () => {
    const village = fresh()
    const tree = village.plants.find((plant) => plant.fruit > 0)!
    stand(village, tree.x, tree.z + 1)
    expect(aheadOf(village.me)).toEqual({ x: tree.x, z: tree.z })
    act(village)
    const slot = village.pockets.findIndex((one) => one?.item.startsWith('fruit:'))
    const shells = village.shells
    sell(village, slot, 99)
    expect(village.shells).toBeGreaterThan(shells)
    expect(village.pockets[slot]).toBe(null)
    expect(buy(village, 'fruit:apple')[0].type).toBe('no')
    village.shells = 0
    expect(buy(village, 'seed:daisy')[0]).toEqual({ type: 'no', why: 'Not enough shells.' })

    expect(greet(village, 'west')[0].type).toBe('gift')
    expect(greet(village, 'west')).toEqual([])
    step(village, DAY)
    expect(greet(village, 'west')[0].type).toBe('gift')
  })
})
