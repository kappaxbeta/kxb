import * as THREE from 'three'
import { BEND, shared } from './world-shader'

/** Loose pixels: what comes off a flower, a tree or a finished piece of work. */
const MOST = 420
export class Motes {
  readonly points: THREE.Points
  private at = new Float32Array(MOST * 3)
  private colour = new Float32Array(MOST * 3)
  private life = new Float32Array(MOST)
  private speed = Array.from({ length: MOST }, () => ({ x: 0, y: 0, z: 0, fall: 0, fade: 1 }))
  private next = 0
  private ink = new THREE.Color()
  private size = { value: 1 }

  constructor() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(this.at, 3))
    geometry.setAttribute('aColour', new THREE.BufferAttribute(this.colour, 3))
    geometry.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1))
    this.points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { ...shared, uSize: this.size },
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
          ${BEND}
          uniform float uSize;
          attribute vec3 aColour;
          attribute float aLife;
          varying vec3 vColour;
          varying float vLife;
          void main() {
            vColour = aColour;
            vLife = aLife;
            vec4 seen = viewMatrix * bent(modelMatrix * vec4(position, 1.0));
            gl_Position = projectionMatrix * seen;
            gl_PointSize = aLife <= 0.0 ? 0.0 : uSize * (0.35 + 0.65 * aLife) / -seen.z;
          }
        `,
        fragmentShader: 'varying vec3 vColour; varying float vLife; void main() { if (vLife <= 0.0) discard; gl_FragColor = vec4(vColour * 1.2, min(1.0, vLife * 2.0)); }',
      }),
    )
    this.points.frustumCulled = false
    this.points.renderOrder = 5
  }

  throw(x: number, y: number, z: number, colour: string, count: number, strong = 1, fall = 5, fade = 1.2): void {
    this.ink.set(colour)
    for (let index = 0; index < count; index += 1) {
      const slot = this.next
      this.next = (this.next + 1) % MOST
      this.at.set([x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3], slot * 3)
      this.colour.set([this.ink.r, this.ink.g, this.ink.b], slot * 3)
      this.life[slot] = 1
      const angle = Math.random() * Math.PI * 2
      this.speed[slot] = { x: Math.sin(angle) * strong * Math.random(), y: strong * (1 + Math.random()), z: Math.cos(angle) * strong * Math.random(), fall, fade }
    }
  }
  update(dt: number, high: number): void {
    this.size.value = high * 0.17
    for (let slot = 0; slot < MOST; slot += 1) {
      if (this.life[slot] <= 0) continue
      const speed = this.speed[slot]
      this.life[slot] -= dt * speed.fade
      speed.y -= speed.fall * dt
      this.at[slot * 3] += speed.x * dt
      this.at[slot * 3 + 1] += speed.y * dt
      this.at[slot * 3 + 2] += speed.z * dt
    }
    for (const name of ['position', 'aColour', 'aLife']) this.points.geometry.attributes[name].needsUpdate = true
  }
}
