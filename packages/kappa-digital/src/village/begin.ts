import { noDuels } from './duel'
import { doorstep, groundAt, HOUSES } from './land'
import { dice } from './random'
import type { Kind, Shape, Village } from './state'
import { clear } from './world'

/** A new village: a few trees somebody else planted, somewhere to sit, and one sculpture to show how it is done. */
export function begin(seed: number, kind: Kind, colour: string, now: number): Village {
  const village: Village = {
    v: 1, seed, me: { kind, colour }, at: { place: 'out', ...doorstep(HOUSES[0]), y: 0, face: 0 }, bits: 120,
    pockets: { 'seed:tulip': 3, 'seed:daisy': 3, 'seed:peach': 1, 'thing:chair': 1, 'thing:towel': 1 },
    plants: [], things: [], shapes: [], next: 1, granted: {}, mail: [], sent: [], fond: {}, shelf: {}, news: now + 25_000, peak: 1, home: { stage: 0, paid: 0, wall: 0, roof: 0 }, club: { on: false, track: 0 }, duel: noDuels(), room: 0,
  }
  const thing = (name: string, x: number, z: number, turn = 0, place: 'out' | 'home' = 'out') => village.things.push({ id: village.next++, kind: name, place, x, y: 0, z, turn })
  thing('bed', -2.5, -2.5, 0, 'home')
  thing('lamp', 0, -3, 0, 'home')
  thing('rug', 0.5, 0.5, 0, 'home')
  thing('telly', 3, -3, 0, 'home')
  thing('couch', -2.5, 3)
  thing('lamp', -4, 3)
  thing('lounger', -6, -11, 2)

  const group = village.next++
  const shape = (one: Partial<Shape> & Pick<Shape, 'shape' | 'x' | 'y' | 'z' | 'w' | 'h' | 'd'>) =>
    village.shapes.push({ id: village.next++, place: 'out', turn: 0, lay: false, colour: 0, finish: 'neon', group, ...one })
  // In the middle of the square, and all of it can be climbed.
  shape({ shape: 'platform', x: 0, y: 0, z: 0, w: 3, h: 0.25, d: 3, colour: 2 })
  shape({ shape: 'pyramid', x: 0, y: 0.25, z: 0, w: 1.5, h: 1, d: 1.5, colour: 1 })
  shape({ shape: 'ring', x: 0, y: 1, z: 0, w: 2.25, h: 2.25, d: 0.25, turn: 2, colour: 0 })
  shape({ shape: 'ball', x: 0, y: 1.75, z: 0, w: 0.75, h: 0.75, d: 0.75, colour: 4, finish: 'solid' })

  const roll = dice(seed)
  const wild = (name: string, count: number, grounds: string[], gap: number) => {
    for (let tries = 0, done = 0; tries < 400 && done < count; tries += 1) {
      const [x, z] = [Math.floor(roll() * 43) - 21, Math.floor(roll() * 43) - 21]
      if (!grounds.includes(groundAt(seed, x, z)) || !clear(village, 'out', x, z)) continue
      if (village.plants.some((one) => Math.max(Math.abs(one.x - x), Math.abs(one.z - z)) < gap)) continue
      // Nothing tall right in front of a house, where it would hide the door.
      if (HOUSES.some((house) => Math.abs(house.x - x) < 4 && z > house.z && z < house.z + 8)) continue
      village.plants.push({ id: village.next++, kind: name, x, z, at: now - 3_600_000, picked: 0 })
      done += 1
    }
  }
  wild('palm', 9, ['sand', 'grass'], 4)
  wild('peach', 2, ['grass'], 3)
  wild('lemon', 2, ['grass'], 3)
  wild('tulip', 4, ['grass'], 1)
  wild('daisy', 4, ['grass'], 1)
  wild('poppy', 3, ['grass'], 1)
  return village
}
