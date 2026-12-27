import * as THREE from 'three'
import type { Door, LootKind, Night } from '../night'
import { AMBER, GOLD, HOT, JOB_COLOURS } from './palette'
import { scrap } from './figures'

/** The things that move or change: loot, locks, the biscuit, marks on the floor and the dots of a guard's round. */

const gleam = (color: string) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.55, flatShading: true })
const at = (mesh: THREE.Mesh, x: number, y: number, z: number) => {
  mesh.position.set(x, y, z)
  return mesh
}

export function lootModel(kind: LootKind): THREE.Group {
  const group = new THREE.Group()
  const gold = gleam(GOLD)
  if (kind === 'tape') {
    group.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.09), gleam('#ff9a3d')), 0, 0.2, 0))
    for (const side of [-0.11, 0.11]) group.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10).rotateX(Math.PI / 2), gleam('#fff4d0')), side, 0.21, 0))
  } else if (kind === 'vase') {
    const profile = [[0.1, 0], [0.2, 0.12], [0.22, 0.26], [0.1, 0.42], [0.15, 0.52]].map(([x, y]) => new THREE.Vector2(x, y))
    group.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 14), new THREE.MeshLambertMaterial({ color: '#d8f6ff', emissive: '#7fdcff', emissiveIntensity: 0.5, side: THREE.DoubleSide })))
  } else if (kind === 'idol') {
    group.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.09, 8, 16, Math.PI * 1.1), gold), 0, 0.2, 0))
    group.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), gold), 0, 0.46, 0))
  } else if (kind === 'crown') {
    group.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.16, 10, 1, true), new THREE.MeshLambertMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.55, side: THREE.DoubleSide })), 0, 0.12, 0))
    for (let point = 0; point < 5; point += 1) {
      const angle = (point / 5) * Math.PI * 2
      group.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.09), gold), Math.cos(angle) * 0.22, 0.27, Math.sin(angle) * 0.22))
    }
  } else {
    const marble = gleam('#e9e4ff')
    group.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.27, 0.22, 10), marble), 0, 0.11, 0))
    group.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), marble), 0, 0.42, 0))
    group.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), marble), 0, 0.4, 0.25))
  }
  return group
}

/** Two leaves that slide into the wall, red while they are locked. */
export class DoorModel {
  readonly group = new THREE.Group()
  private leaves: THREE.Mesh[]
  private glass = new THREE.MeshLambertMaterial({ color: HOT, emissive: HOT, emissiveIntensity: 0.55, transparent: true, opacity: 0.8 })
  private bar: THREE.Mesh
  private gap = 0

  constructor(private door: Door) {
    const [one, other] = door.tiles
    this.group.position.set((one.x + other.x) / 2, 0, (one.y + other.y) / 2)
    if (door.upright) this.group.rotation.y = -Math.PI / 2
    this.leaves = [0, 1].map(() => new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 0.16), this.glass))
    this.bar = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.24), new THREE.MeshBasicMaterial({ color: JOB_COLOURS.keys }))
    this.bar.position.y = 1.02
    this.group.add(...this.leaves, this.bar)
    this.group.visible = door.locked
  }

  /** `work` is how far a pick has got, 0 to 1. `near` is a guard, who just walks through. */
  set(open: boolean, work: number, near: boolean, dt: number): void {
    if (!this.door.locked) return
    this.gap += ((open || near ? 1 : 0) - this.gap) * Math.min(1, dt * 9)
    this.leaves.forEach((leaf, side) => {
      leaf.position.set((side ? 1 : -1) * (0.5 + this.gap * 0.46), 0.45, 0)
      leaf.scale.x = 1 - this.gap * 0.86
    })
    this.bar.visible = !open && work > 0
    this.bar.scale.x = Math.max(0.01, work)
  }

  dispose(): void {
    scrap(this.group)
  }
}

export const biscuitModel = (): THREE.Mesh => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 12).rotateX(Math.PI / 2), gleam('#e0a15a'))
  mesh.visible = false
  return mesh
}

/** Small lights that are moved about and shown as many as are wanted. */
export class Dots {
  readonly mesh: THREE.InstancedMesh
  private used = 0
  private place = new THREE.Matrix4()

  constructor(private room = 48) {
    this.mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.9, depthWrite: false }), room)
    this.mesh.frustumCulled = false
  }
  begin(): void {
    this.used = 0
  }
  add(x: number, y: number, size: number): void {
    if (this.used >= this.room) return
    this.mesh.setMatrixAt(this.used, this.place.makeScale(size, 1, size).setPosition(x, 0.06, y))
    this.used += 1
  }
  end(): void {
    this.mesh.count = this.used
    this.mesh.instanceMatrix.needsUpdate = true
  }
  dispose(): void {
    this.mesh.dispose()
    scrap(this.mesh)
  }
}

/** "Here", from Eyes: rings going out, and a beam to find it by. */
export class MarkModel {
  readonly group = new THREE.Group()
  private ring: THREE.Mesh
  constructor() {
    const light = new THREE.MeshBasicMaterial({ color: JOB_COLOURS.eyes, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 32).rotateX(-Math.PI / 2), light)
    this.ring.position.y = 0.07
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), light.clone())
    beam.position.y = 1.2
    this.group.add(this.ring, beam)
  }
  show(x: number, y: number, age: number): void {
    this.group.position.set(x, 0, y)
    this.ring.scale.setScalar(0.5 + ((age * 1.3) % 1) * 1.2)
  }
  dispose(): void {
    scrap(this.group)
  }
}

export const doorModels = (night: Night): DoorModel[] => night.plan.doors.map((door) => new DoorModel(door))
