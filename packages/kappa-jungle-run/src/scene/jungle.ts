import * as THREE from 'three'
import { regionAt, type RegionId } from '../course'
import { paintedMaterial } from './bend'
import { banana, bush, curtain, fern, giant, ruin } from './plants'
import type { Piece, View } from './view'

/** How much jungle there is at once, and how much of that is behind him. */
const LONG = 190
const BEHIND = 34

interface Bed {
  make: (seed: number) => THREE.BufferGeometry
  /** How many different ones, and how many of each. */
  kinds: number
  many: number
  near: number
  far: number
  y: readonly [number, number]
  size: readonly [number, number]
  /** Only in these parts, when it is not everywhere. */
  only?: readonly RegionId[]
}

/** The planting plan. Nearest the course first. */
const BEDS: readonly Bed[] = [
  { make: curtain, kinds: 2, many: 13, near: 6.5, far: 15, y: [19, 25], size: [0.8, 1.2] },
  { make: banana, kinds: 2, many: 18, near: 9, far: 17, y: [-9, -4], size: [0.9, 1.5] },
  { make: fern, kinds: 3, many: 15, near: 10, far: 26, y: [-13, -6], size: [0.9, 1.4] },
  { make: bush, kinds: 3, many: 34, near: 5, far: 46, y: [-15, -10], size: [1, 1.9] },
  { make: giant, kinds: 3, many: 12, near: 20, far: 52, y: [-18, -14], size: [0.85, 1.35] },
  { make: ruin, kinds: 2, many: 7, near: 12, far: 24, y: [-10, -4], size: [0.8, 1.15], only: ['ruins', 'night'] },
]

/** The same number every time for the same three. */
function chance(a: number, b: number, c: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return n - Math.floor(n)
}

/**
 * The jungle either side.
 *
 * It is a belt: a fixed number of plants on a loop as long as the view, and
 * one that has gone by behind comes round again in front, somewhere a little
 * different. So it goes on for ever and is never built twice.
 */
export class Jungle implements Piece {
  readonly object = new THREE.Group()
  private material = paintedMaterial()
  private rows: { bed: Bed; mesh: THREE.InstancedMesh; key: number; laps: Int32Array }[] = []
  private matrix = new THREE.Matrix4()
  private turn = new THREE.Quaternion()

  constructor() {
    BEDS.forEach((bed, b) => {
      for (let kind = 0; kind < bed.kinds; kind += 1) {
        const mesh = new THREE.InstancedMesh(bed.make(b * 10 + kind), this.material, bed.many)
        mesh.frustumCulled = false
        this.object.add(mesh)
        this.rows.push({ bed, mesh, key: b * 10 + kind, laps: new Int32Array(bed.many).fill(-99) })
      }
    })
  }

  update({ s }: View): void {
    for (const { bed, mesh, key, laps } of this.rows) {
      let moved = false
      for (let n = 0; n < bed.many; n += 1) {
        const seat = ((n + chance(n, key, 1) * 0.8) / bed.many) * LONG
        const lap = Math.floor((s - BEHIND - seat) / LONG) + 1
        if (lap === laps[n]) continue
        laps[n] = lap
        moved = true
        const at = lap * LONG + seat
        const side = chance(n, key, lap + 2) < 0.5 ? -1 : 1
        const out = bed.near + chance(n, key, lap + 3) ** 1.4 * (bed.far - bed.near)
        const size = bed.size[0] + chance(n, key, lap + 4) * (bed.size[1] - bed.size[0])
        const y = bed.y[0] + chance(n, key, lap + 5) * (bed.y[1] - bed.y[0])
        const shown = !bed.only || bed.only.includes(regionAt(at).id)
        // The ruins look at whoever is coming; everything else looks anywhere.
        this.turn.setFromAxisAngle(UP, bed.make === ruin ? -side * 0.6 : chance(n, key, lap + 6) * Math.PI * 2)
        this.matrix.compose(new THREE.Vector3(side * out, y, -at), this.turn, new THREE.Vector3().setScalar(shown ? size : 0))
        mesh.setMatrixAt(n, this.matrix)
      }
      if (moved) mesh.instanceMatrix.needsUpdate = true
    }
  }

  dispose(): void {
    for (const { mesh } of this.rows) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
    this.material.dispose()
  }
}

const UP = new THREE.Vector3(0, 1, 0)
