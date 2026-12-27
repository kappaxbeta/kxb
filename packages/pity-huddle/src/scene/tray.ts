import * as THREE from 'three'
import type { Dir, Room } from '../rules'
import { Batch } from './batch'
import { Floor, WAYS } from './floor'
import { pillarModel, trayModel } from './models'

/**
 * The room itself: a tray with a floor in it, which leans when it is told to
 * and swings back. Everybody stands in `group`, so they lean with it.
 */
const LEAN = 0.2
const STIFF = 210
const DAMP = 17

export class Tray {
  readonly group = new THREE.Group()
  readonly floor = new Floor()
  private pillars: Batch
  private trays = new Map<string, Batch>()
  private room: Room | null = null
  private lean = { x: 0, z: 0, goX: 0, goZ: 0, toX: 0, toZ: 0, left: 0 }
  private share = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1

  constructor(private glass: THREE.Material) {
    this.pillars = new Batch(pillarModel(), glass, 16)
    this.group.add(this.floor.mesh, this.pillars.mesh)
  }

  lay(room: Room): void {
    this.room = room
    this.floor.lay(room)
    const key = `${room.wide}x${room.high}`
    if (!this.trays.has(key)) {
      const tray = new Batch(trayModel(room.wide, room.high), this.glass, 1)
      this.trays.set(key, tray)
      this.group.add(tray.mesh)
    }
  }

  /** Leans that way for so long; a small one is for a tilt that moves nobody. */
  tip(dir: Dir, seconds: number, much = 1): void {
    const [x, y] = WAYS[dir]
    Object.assign(this.lean, { toX: y * LEAN * much * this.share, toZ: -x * LEAN * much * this.share, left: seconds })
  }

  update(dt: number): void {
    const { lean, room } = this
    if (!room) return
    lean.left -= dt
    if (lean.left <= 0) lean.toX = lean.toZ = 0
    // In small steps, or a slow frame would throw the spring off.
    for (let left = dt; left > 0; left -= 0.008) {
      const step = Math.min(0.008, left)
      lean.goX += ((lean.toX - lean.x) * STIFF - lean.goX * DAMP) * step
      lean.goZ += ((lean.toZ - lean.z) * STIFF - lean.goZ * DAMP) * step
      lean.x += lean.goX * step
      lean.z += lean.goZ * step
    }
    this.group.rotation.set(lean.x, 0, lean.z)
    this.pillars.begin()
    for (const tile of room.walls) this.pillars.add((tile % room.wide) - (room.wide - 1) / 2, 0, Math.floor(tile / room.wide) - (room.high - 1) / 2, { own: (tile * 0.37) % 1, turn: (tile % 4) * (Math.PI / 2) })
    this.pillars.end()
    for (const [key, tray] of this.trays) {
      tray.begin()
      if (key === `${room.wide}x${room.high}`) tray.add(0, 0, 0, {})
      tray.end()
    }
  }

  dispose(): void {
    for (const one of [this.floor, this.pillars, ...this.trays.values()]) one.dispose()
  }
}
