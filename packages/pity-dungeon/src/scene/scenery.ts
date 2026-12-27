import * as THREE from 'three'
import { floorOf, type Run } from '../rules'
import { Batch } from './batch'
import { CYAN, INK } from './palette'
import { X, Z } from './place'
import { doorModel, FLOOR_LOOKS, pillarModel, wallModel } from './room'

/** The room itself: its pillars, its back wall, and a shutter that sinks into the floor when the room is yours. */
const SHUT = new THREE.Color(INK).lerp(new THREE.Color('#ffffff'), 0.25)
const OPEN = new THREE.Color(CYAN)

export class Scenery {
  readonly group = new THREE.Group()
  private pillars: Batch[]
  private wall: Batch
  private door: Batch
  private up = 0
  private tint = new THREE.Color()

  constructor(glass: THREE.Material) {
    this.pillars = Array.from({ length: FLOOR_LOOKS }, (_, floor) => new Batch(pillarModel(floor), glass, 12))
    this.wall = new Batch(wallModel(), glass, 1)
    this.door = new Batch(doorModel(), glass, 1)
    this.group.add(...this.pillars.map((one) => one.mesh), this.wall.mesh, this.door.mesh)
  }

  update(run: Run, dt: number): void {
    const open = run.stage.at === 'offer' || run.stage.at === 'out'
    this.up += (Number(open) - this.up) * (1 - Math.exp(-dt * 7))
    const floor = floorOf(run.room)
    this.pillars.forEach((batch, index) => {
      batch.begin()
      // A quarter turn each, so that the same column twice does not look like it.
      if (index === floor) for (const { x, y } of run.walls) batch.add(X(x), 0, Z(y), { own: ((x * 7 + y * 3) % 10) / 10, turn: floor === 2 ? 0 : ((x * 5 + y * 3) % 4) * (Math.PI / 2) })
      batch.end()
    })
    this.wall.begin()
    this.wall.add(0, 0, 0, {})
    this.wall.end()
    this.door.begin()
    this.door.add(0, this.up * -1.2, 0, { tint: this.tint.copy(SHUT).lerp(OPEN, this.up) })
    this.door.end()
  }

  dispose(): void {
    for (const one of [...this.pillars, this.wall, this.door]) one.dispose()
  }
}
