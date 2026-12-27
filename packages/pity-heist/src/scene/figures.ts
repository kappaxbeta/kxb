import * as THREE from 'three'
import { AMBER } from './palette'

/** The people: thieves in stripes, and guards who are a head taller and sorrier. */

const flat = (color: string, glow = 0.35): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow })
const part = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number, z = 0): THREE.Mesh => {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(0, y, z)
  return mesh
}

export class Figure {
  readonly group = new THREE.Group()
  private body = new THREE.Group()
  private hats: THREE.MeshLambertMaterial[] = []
  private ring: THREE.Mesh | null = null
  private walked = 0
  private turned = 0

  constructor(kind: 'thief' | 'guard', me = false) {
    this.group.add(this.body)
    if (kind === 'thief') this.thief()
    else this.guard()
    if (!me) return
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }))
    this.ring.rotation.x = -Math.PI / 2
    this.ring.position.y = 0.03
    this.group.add(this.ring)
  }

  private thief(): void {
    const white = flat('#f4f0ff')
    const black = flat('#1a1530', 0.1)
    for (let stripe = 0; stripe < 5; stripe += 1) this.body.add(part(new THREE.CylinderGeometry(0.23 - stripe * 0.012, 0.24 - stripe * 0.012, 0.1, 14), stripe % 2 ? black : white, 0.2 + stripe * 0.1))
    this.body.add(part(new THREE.SphereGeometry(0.2, 16, 12), flat('#ffd9c2'), 0.82))
    this.body.add(part(new THREE.BoxGeometry(0.36, 0.09, 0.1), black, 0.85, 0.14))
    const [hat, bobble] = [flat('#ffffff', 0.8), flat('#ffffff', 0.8)]
    this.hats = [hat, bobble]
    this.body.add(part(new THREE.SphereGeometry(0.215, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0.9))
    this.body.add(part(new THREE.SphereGeometry(0.075, 10, 8), bobble, 1.13))
  }

  private guard(): void {
    const coat = flat('#3b56c9', 0.3)
    this.body.add(part(new THREE.CylinderGeometry(0.24, 0.32, 0.8, 14), coat, 0.5))
    this.body.add(part(new THREE.SphereGeometry(0.21, 16, 12), flat('#ffcfae'), 1.06))
    this.body.add(part(new THREE.CylinderGeometry(0.24, 0.22, 0.13, 14), coat, 1.23))
    this.body.add(part(new THREE.BoxGeometry(0.34, 0.03, 0.18), flat('#141b45', 0.1), 1.17, 0.2))
    this.body.add(part(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 8).rotateX(Math.PI / 2), flat(AMBER, 1), 0.68, 0.32))
  }

  /** The hat is what you do; the bobble is your other job, when there are only two of you. */
  wear(first: string, second: string): void {
    this.hats[0]?.color.set(first)
    this.hats[0]?.emissive.set(first)
    this.hats[1]?.color.set(second)
    this.hats[1]?.emissive.set(second)
  }

  stand(x: number, y: number, fx: number, fy: number, moving: boolean, dt: number): void {
    this.group.position.set(x, 0, y)
    const goal = Math.atan2(fx, fy)
    this.turned += Math.atan2(Math.sin(goal - this.turned), Math.cos(goal - this.turned)) * Math.min(1, dt * 12)
    this.body.rotation.y = this.turned
    this.walked = moving ? this.walked + dt * 13 : 0
    this.body.position.y = Math.abs(Math.sin(this.walked)) * 0.07
    this.body.rotation.z = Math.sin(this.walked) * 0.07
  }

  dispose(): void {
    scrap(this.group)
  }
}

export function scrap(group: THREE.Object3D): void {
  group.traverse((one) => {
    if (!(one instanceof THREE.Mesh)) return
    one.geometry.dispose()
    for (const material of [one.material].flat() as THREE.Material[]) material.dispose()
  })
}
