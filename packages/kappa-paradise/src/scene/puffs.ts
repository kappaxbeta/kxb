import * as THREE from 'three'
import { bendable } from './bend'
import type { Piece, View } from './view'

/**
 * The little bursts: leaves off a shaken tree, dust where something was put
 * down, a sparkle over a seed. A fixed handful of flat scraps, thrown and left
 * to fall. They say "that happened", which a button press on a phone otherwise
 * never does.
 */
const MANY = 64
const PARTY = ['#ff7ab8', '#ffd23f', '#6fd3ff', '#9be36a', '#ffffff'] as const
interface Scrap {
  mesh: THREE.Mesh
  speed: THREE.Vector3
  spin: number
  left: number
  life: number
}

export class Puffs implements Piece {
  readonly object = new THREE.Group()
  private shape = new THREE.PlaneGeometry(0.16, 0.16)
  private scraps: Scrap[] = []
  private next = 0
  private party = 0

  constructor() {
    for (let n = 0; n < MANY; n += 1) {
      const mesh = new THREE.Mesh(this.shape, bendable(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false })))
      mesh.visible = false
      mesh.frustumCulled = false
      this.object.add(mesh)
      this.scraps.push({ mesh, speed: new THREE.Vector3(), spin: 0, left: 0, life: 1 })
    }
  }

  burst(x: number, y: number, z: number, colours: readonly string[], count: number, lift: number): void {
    for (let n = 0; n < count; n += 1) {
      const scrap = this.scraps[this.next++ % MANY]
      const turn = Math.random() * Math.PI * 2
      scrap.mesh.position.set(x + Math.cos(turn) * 0.25, y + Math.random() * 0.3, z + Math.sin(turn) * 0.25)
      scrap.speed.set(Math.cos(turn) * (0.6 + Math.random()), lift * (0.6 + Math.random() * 0.8), Math.sin(turn) * (0.6 + Math.random()))
      scrap.spin = (Math.random() - 0.5) * 14
      scrap.life = scrap.left = 0.7 + Math.random() * 0.5
      ;(scrap.mesh.material as THREE.MeshBasicMaterial).color.set(colours[(n + this.next) % colours.length])
      scrap.mesh.visible = true
    }
  }

  update({ cues, village, me, others, dt }: View): void {
    for (const cue of cues) {
      if (cue.type === 'shook') {
        const tree = village.plants.find((plant) => plant.id === cue.id)
        if (tree) this.burst(tree.x + 0.5, 1.5, tree.z + 0.5, ['#6fc24f', '#8fdc62', '#4fa53d'], 12, 1.2)
      } else if (cue.type === 'planted') {
        const plant = village.plants.find((one) => one.id === cue.id)
        if (plant) this.burst(plant.x + 0.5, 0.1, plant.z + 0.5, ['#fff3a8', '#ffffff', '#b98454'], 8, 2.2)
      } else if (cue.type === 'placed') {
        const thing = village.things.find((one) => one.id === cue.id)
        if (thing) this.burst(thing.x + 0.5, 0.1, thing.z + 0.5, ['#f3ead2', '#e6d4a6'], 8, 1.6)
      } else if (cue.type === 'picked') {
        this.burst(cue.x + (cue.what === 'plant' ? 0.5 : 0), 0.2, cue.z + (cue.what === 'plant' ? 0.5 : 0), ['#f3ead2', '#b98454'], 6, 1.8)
      }
    }
    // Confetti off anybody dancing, a little at a time.
    this.party -= dt
    if (this.party <= 0) {
      this.party = 0.25
      if (village.me.pose === 'dance') this.burst(me.x, 1.1, me.z, PARTY, 2, 2.4)
      for (const other of others) if (other.pose === 'dance' && other.place === village.me.place) this.burst(other.x, 1.1, other.z, PARTY, 1, 2.4)
    }
    for (const scrap of this.scraps) {
      if (scrap.left <= 0) continue
      scrap.left -= dt
      scrap.speed.y -= dt * 5.5
      scrap.mesh.position.addScaledVector(scrap.speed, dt)
      scrap.mesh.rotation.x += scrap.spin * dt
      scrap.mesh.rotation.z += scrap.spin * dt * 0.7
      ;(scrap.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, (scrap.left / scrap.life) * 2)
      if (scrap.left <= 0 || scrap.mesh.position.y < 0) scrap.mesh.visible = false
    }
  }

  dispose(): void {
    this.shape.dispose()
    for (const scrap of this.scraps) (scrap.mesh.material as THREE.Material).dispose()
  }
}
