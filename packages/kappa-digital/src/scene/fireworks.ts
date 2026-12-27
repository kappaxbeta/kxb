import * as THREE from 'three'
import { BLOOM, FUSE, peakOf, RISE, type Rocket } from '../village'
import { BEND, shared } from './world-shader'

/**
 * Fireworks. Nothing here remembers anything: where every spark is follows from
 * when the fuse was lit and from the rocket's number, so that two people who
 * watch the same one see the same one.
 */
const SPARKS = 260
const TRAIL = 26
const MOST = 8
const COLOURS = [
  ['#ff4fb0', '#fffb96', '#ffffff'],
  ['#01e6ff', '#b967ff', '#ffffff'],
  ['#05ffa1', '#fffb96', '#01cdfe'],
  ['#ff9a3c', '#ff3f7f', '#fffb96'],
  ['#b967ff', '#ff71ce', '#05ffa1'],
] as const
/** The same number for the same question, every time. */
const roll = (seed: number, index: number): number => {
  const wild = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453
  return wild - Math.floor(wild)
}

/** Which way a spark goes: a ball, a ring, a heart or a star, whichever this one is. */
function way(shape: number, index: number, seed: number, into: THREE.Vector3): void {
  const share = index / SPARKS
  const round = share * Math.PI * 2
  if (shape === 0) {
    const high = 1 - 2 * ((index + 0.5) / SPARKS)
    const wide = Math.sqrt(1 - high * high)
    into.set(Math.cos(index * 2.39996) * wide, high, Math.sin(index * 2.39996) * wide).multiplyScalar(0.8 + roll(seed, index) * 0.3)
  } else if (shape === 1) {
    // Two rings, one across the other.
    const tilt = index % 2 ? 0.5 : -0.6
    into.set(Math.cos(round), Math.sin(round) * Math.sin(tilt), Math.sin(round) * Math.cos(tilt)).multiplyScalar(index % 2 ? 1.1 : 0.75)
  } else if (shape === 2) {
    into.set(Math.sin(round) ** 3, (13 * Math.cos(round) - 5 * Math.cos(2 * round) - 2 * Math.cos(3 * round) - Math.cos(4 * round)) / 16, (roll(seed, index) - 0.5) * 0.25)
  } else {
    const point = 0.45 + 0.65 * Math.abs(((share * 5) % 1) * 2 - 1) ** 1.4
    into.set(Math.sin(round) * point, Math.cos(round) * point, (roll(seed, index) - 0.5) * 0.25)
  }
}

export class Fireworks {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>
  /** The colour the whole picture takes from it, and never quickly. */
  readonly wash = new THREE.Color(0, 0, 0)
  private at = new Float32Array(MOST * (SPARKS + TRAIL) * 3)
  private ink = new Float32Array(MOST * (SPARKS + TRAIL) * 4)
  private size = { value: 1 }
  private count = 0
  private go = new THREE.Vector3()
  private colour = new THREE.Color()
  private want = new THREE.Color()

  constructor() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(this.at, 3))
    geometry.setAttribute('aInk', new THREE.BufferAttribute(this.ink, 4))
    this.points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { ...shared, uSize: this.size },
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
          ${BEND}
          uniform float uSize;
          attribute vec4 aInk;
          varying vec4 vInk;
          void main() {
            vInk = aInk;
            vec4 seen = viewMatrix * bent(modelMatrix * vec4(position, 1.0));
            gl_Position = projectionMatrix * seen;
            gl_PointSize = uSize * (0.45 + 0.55 * aInk.a) / -seen.z;
          }
        `,
        // Square, like everything else that flies here, with a lighter middle.
        fragmentShader: /* glsl */ `
          varying vec4 vInk;
          void main() {
            vec2 off = abs(gl_PointCoord - 0.5);
            float core = 1.0 - smoothstep(0.1, 0.3, max(off.x, off.y));
            gl_FragColor = vec4(mix(vInk.rgb, vec3(1.0), core * 0.5), vInk.a * (0.7 + 0.3 * core));
          }
        `,
      }),
    )
    this.points.frustumCulled = false
    this.points.renderOrder = 6
  }

  private spark(x: number, y: number, z: number, life: number): void {
    this.at.set([x, y, z], this.count * 3)
    this.ink.set([this.colour.r, this.colour.g, this.colour.b, Math.max(0, life)], this.count * 4)
    this.count += 1
  }

  /** Returns whether anything is bursting, which is when everybody looks up. */
  update(rockets: readonly Rocket[], now: number, dt: number, high: number): boolean {
    this.size.value = high * 0.2
    this.count = 0
    this.want.setRGB(0, 0, 0)
    let bursting = false
    for (const { x, y, z, at, seed, place } of rockets.slice(0, MOST)) {
      const time = (now - at) / 1000
      const top = peakOf(place, seed)
      const inks = COLOURS[seed % COLOURS.length]
      const rise = Math.min(1, Math.max(0, (time - FUSE) / RISE))
      // Outdoors it leans away from the eye, into the sky, where there is room for it.
      const lean = place === 'out' ? -5 : -0.5
      const up = (share: number) => y + 0.4 + (top - 0.4) * (1 - (1 - share) ** 2)
      if (time < 0) continue
      if (time < FUSE) {
        for (let index = 0; index < 8; index += 1) {
          const age = (time * 3 + index / 8) % 1
          this.colour.set(index % 2 ? '#fffb96' : '#ff9a3c')
          this.spark(x + (roll(seed + index, Math.floor(time * 3)) - 0.5) * age * 0.7, y + 0.12 + age * 0.3, z + 0.12 + age * 0.2, 1 - age)
        }
        continue
      }
      const after = time - FUSE - RISE
      if (after < 0.35)
        for (let index = 0; index < TRAIL; index += 1) {
          const share = rise - index * 0.022
          if (share <= 0) break
          this.colour.set(inks[index % 2])
          this.spark(x + (roll(seed, index) - 0.5) * 0.02 * index, up(share), z + lean * share, (1 - index / TRAIL) * (1 - Math.max(0, after) / 0.35))
        }
      if (after < 0 || after > BLOOM) continue
      bursting = true
      const wide = (place === 'out' ? 3.1 : 1.7) * (1 - Math.exp(-after * 2.6))
      const fall = 0.45 * after * after * (place === 'out' ? 1 : 0.45)
      const life = 1 - after / BLOOM
      for (let index = 0; index < SPARKS; index += 1) {
        way(Math.floor(seed / 7) % 4, index, seed, this.go)
        this.colour.set(inks[after > 0.9 && index % 3 === 0 ? 2 : index % 2])
        // They go out one by one, not all at once.
        const own = Math.min(1, life * (1.25 + roll(seed, index)) - 0.12)
        if (own > 0.02) this.spark(x + this.go.x * wide, y + top + this.go.y * wide - fall, z + lean + this.go.z * wide, own)
      }
      this.colour.set(inks[0]).multiplyScalar(Math.min(1, after / 0.3) * life * life)
      this.want.setRGB(Math.max(this.want.r, this.colour.r), Math.max(this.want.g, this.colour.g), Math.max(this.want.b, this.colour.b))
    }
    // Eased both ways, so that however many there are the picture swells and never flashes.
    this.wash.lerp(this.want, 1 - Math.exp(-dt * 3.5))
    const { geometry } = this.points
    geometry.setDrawRange(0, this.count)
    if (this.count > 0) for (const name of ['position', 'aInk']) geometry.attributes[name].needsUpdate = true
    return bursting
  }
  dispose(): void {
    this.points.geometry.dispose()
    this.points.material.dispose()
  }
}
