import * as THREE from 'three'
import { EDGE, groundAt, type Ground } from '../village'
import { Kit, type Look } from './kit'

const COLOURS: Record<Exclude<Ground, 'sea' | 'pool'>, [Look, Look]> = {
  grass: [{ colour: '#6fe3c8', edge: 0.1 }, { colour: '#63d8c4', edge: 0.1 }],
  sand: [{ colour: '#ffd9b8', edge: 0.05 }, { colour: '#ffd1b5', edge: 0.05 }],
  path: [{ colour: '#ecd9f5', edge: 0.18 }, { colour: '#b48bea', edge: 0.18 }],
}
const CLIFF: Look = { colour: '#a67cf0', edge: 0.7 }
const dry = (ground: Ground): ground is keyof typeof COLOURS => ground !== 'sea' && ground !== 'pool'

/** The island, a tile at a time, with a step down wherever there is water. */
export function groundGeometry(seed: number): THREE.BufferGeometry {
  const kit = new Kit()
  for (let x = -EDGE; x <= EDGE; x += 1)
    for (let z = -EDGE; z <= EDGE; z += 1) {
      const ground = groundAt(seed, x, z)
      if (!dry(ground)) continue
      const look = COLOURS[ground][(x + z) & 1]
      const [a, b, c, d] = [x - 0.5, x + 0.5, z - 0.5, z + 0.5]
      kit.quad([a, 0, d], [b, 0, d], [b, 0, c], [a, 0, c], look)
      if (!dry(groundAt(seed, x, z + 1))) kit.quad([a, -0.7, d], [b, -0.7, d], [b, 0, d], [a, 0, d], CLIFF, 1, 0.7)
      if (!dry(groundAt(seed, x, z - 1))) kit.quad([b, -0.7, c], [a, -0.7, c], [a, 0, c], [b, 0, c], CLIFF, 1, 0.7)
      if (!dry(groundAt(seed, x + 1, z))) kit.quad([b, -0.7, d], [b, -0.7, c], [b, 0, c], [b, 0, d], CLIFF, 1, 0.7)
      if (!dry(groundAt(seed, x - 1, z))) kit.quad([a, -0.7, c], [a, -0.7, d], [a, 0, d], [a, 0, c], CLIFF, 1, 0.7)
    }
  return kit.build()
}
