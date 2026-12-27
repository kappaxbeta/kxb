import * as THREE from 'three'
import { blocks, type Night } from '../night'
import type { Heist } from '../rules'
import { AMBER, HOT } from './palette'

/**
 * What a guard can see, lying on the floor as light. It stops at walls because
 * their eyes do: this is the rule itself, drawn, so if you are not in the light
 * you are not seen.
 */
const RAYS = 30
/** Half the angle in ../night/sight: the arc-cosine of the root of 0.72. */
const HALF = 0.557
const calm = new THREE.Color(AMBER)
const sure = new THREE.Color(HOT)

export class Cone {
  readonly mesh: THREE.Mesh
  private spots = new Float32Array((RAYS + 2) * 3)
  private lights = new Float32Array((RAYS + 2) * 3)
  private colour = new THREE.Color()
  private face = 0

  constructor() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(this.spots, 3).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute('color', new THREE.BufferAttribute(this.lights, 3).setUsage(THREE.DynamicDrawUsage))
    geometry.setIndex(Array.from({ length: RAYS }, (_, ray) => [0, ray + 2, ray + 1]).flat())
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
    this.mesh.frustumCulled = false
  }

  shine(heist: Heist, night: Night, x: number, y: number, fx: number, fy: number, reach: number, worry: number, dt: number): void {
    const goal = Math.atan2(fy, fx)
    this.face += Math.atan2(Math.sin(goal - this.face), Math.cos(goal - this.face)) * Math.min(1, dt * 14)
    this.colour.copy(calm).lerp(sure, worry)
    const shut = (door: number) => !heist.doors[door].open
    this.put(0, x, y, 0.62)
    for (let ray = 0; ray <= RAYS; ray += 1) {
      const angle = this.face + (ray / RAYS - 0.5) * 2 * HALF
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
      let far = 0.3
      while (far < reach && !blocks(night.plan, Math.round(x + dx * far), Math.round(y + dy * far), shut)) far += 0.12
      far = Math.min(far, reach)
      this.put(ray + 1, x + dx * far, y + dy * far, 0.5 - (far / reach) * 0.36)
    }
    this.mesh.geometry.attributes.position.needsUpdate = true
    this.mesh.geometry.attributes.color.needsUpdate = true
  }

  private put(index: number, x: number, y: number, light: number): void {
    this.spots.set([x, 0.05, y], index * 3)
    this.lights.set([this.colour.r * light, this.colour.g * light, this.colour.b * light], index * 3)
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
  }
}
