import * as THREE from 'three'
import type { SlabKind } from '../course'
import { bend, BEND_HEAD } from './bend'
import { ink } from './kit'
import type { Piece, View } from './view'

const MOST = 420

interface Spark {
  at: THREE.Vector3
  go: THREE.Vector3
  colour: THREE.Color
  size: number
  age: number
  life: number
  heavy: number
}

/** What flies up when he lands on something, by what it was. */
const DUST: Record<SlabKind, readonly string[]> = {
  stone: ['#8fd24a', '#dcd7b8', '#6bb03a'],
  log: ['#a27648', '#8fd24a', '#6b452a'],
  leaf: ['#c8f06a', '#5fc24a'],
  bridge: ['#ecca94', '#b07a44'],
  crumble: ['#e2a37c', '#9a5f4c', '#ecb48e'],
  raft: ['#ffcf4a', '#cfc7a0'],
  mushroom: ['#fff8ea', '#ffb2d0'],
}

/** Everything small and short-lived: dust, bits of leaf, and the light off a ball he has just had. */
export class Sparks implements Piece {
  readonly object: THREE.Points
  private sparks: Spark[] = []
  private at = new THREE.BufferAttribute(new Float32Array(MOST * 3), 3)
  private colour = new THREE.BufferAttribute(new Float32Array(MOST * 4), 4)
  private size = new THREE.BufferAttribute(new Float32Array(MOST), 1)
  private geometry = new THREE.BufferGeometry()
  private material: THREE.ShaderMaterial
  private owed = 0

  constructor() {
    for (const [name, attribute] of [['position', this.at], ['paint', this.colour], ['size', this.size]] as const) {
      attribute.setUsage(THREE.DynamicDrawUsage)
      this.geometry.setAttribute(name, attribute)
    }
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...bend, uTall: { value: 800 } },
      vertexShader: /* glsl */ `
        ${BEND_HEAD}
        uniform float uTall;
        attribute vec4 paint;
        attribute float size;
        varying vec4 vPaint;
        void main() {
          vPaint = paint;
          vec4 view = viewMatrix * bent(modelMatrix * vec4(position, 1.0));
          gl_Position = projectionMatrix * view;
          gl_PointSize = size * uTall / max(0.5, -view.z);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vPaint;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          gl_FragColor = vec4(vPaint.rgb, vPaint.a * smoothstep(1.0, 0.55, r));
          #include <colorspace_fragment>
        }`,
    })
    this.object = new THREE.Points(this.geometry, this.material)
    this.object.frustumCulled = false
    this.object.renderOrder = 6
  }

  private throw(many: number, make: () => Partial<Spark> & { at: THREE.Vector3; go: THREE.Vector3 }): void {
    for (let n = 0; n < many; n += 1) {
      if (this.sparks.length >= MOST) this.sparks.shift()
      this.sparks.push({ colour: ink('#ffffff'), size: 0.12, age: 0, life: 0.6, heavy: 6, ...make() })
    }
  }

  update(view: View): void {
    const { s, x, y, dt, aura, run } = view
    const about = (r: number) => (Math.random() * 2 - 1) * r
    const here = (up: number, r = 0.3) => new THREE.Vector3(x + about(r), y + up + about(r * 0.5), -s + about(r))
    // Whatever flies off him keeps some of his speed.
    const along = -run.speed
    const dust = (kind: SlabKind, many: number, up: number) =>
      this.throw(many, () => ({
        at: here(0.05, 0.4),
        go: new THREE.Vector3(about(3), Math.random() * up, along * (0.35 + Math.random() * 0.4)),
        colour: ink(DUST[kind][Math.floor(Math.random() * DUST[kind].length)]),
        size: 0.08 + Math.random() * 0.1,
        life: 0.35 + Math.random() * 0.4,
        heavy: 9,
      }))
    const shine = (many: number, wild: number, up = 0.9, size = 0.13) =>
      this.throw(many, () => ({ at: here(up, 0.4), go: new THREE.Vector3(about(wild), about(wild) + 1.5, along * 0.75 + about(wild)), colour: aura, size: size * (0.6 + Math.random()), life: 0.3 + Math.random() * 0.5, heavy: 1 }))

    for (const cue of view.cues) {
      if (cue.type === 'land') dust(cue.kind, cue.hard ? 16 : 8, cue.hard ? 4 : 2.4)
      else if (cue.type === 'jump') dust(run.course.slabs.find((one) => one.s0 <= run.s && one.s1 >= run.s - 2)?.kind ?? 'stone', 6, 2)
      else if (cue.type === 'bounce') dust('mushroom', 22, 6)
      else if (cue.type === 'crumble') dust('crumble', 12, 3)
      else if (cue.type === 'grab') dust('stone', 10, 3)
      else if (cue.type === 'flap') shine(10, 3, 0.6)
      else if (cue.type === 'orb') this.throw(cue.orb.worth > 1 ? 20 : 8, () => ({ at: new THREE.Vector3(cue.orb.x, cue.orb.y, -cue.orb.s), go: new THREE.Vector3(about(3.4), about(3.4), along * 0.85 + about(2)), colour: aura, size: 0.13, life: 0.4, heavy: 0 }))
      else if (cue.type === 'charge') shine(36, 5, 1, 0.16)
      else if (cue.type === 'rescue') shine(60, 7, 0.8, 0.2)
      else if (cue.type === 'bump') {
        dust('log', 14, 5)
        if (cue.spilled > 0) shine(cue.spilled * 2, 6, 1, 0.2)
      }
    }
    // What he leaves behind him when there is something in reserve.
    const trail = view.posing ? 0 : run.lift ? 90 : run.phase === 'going' ? Math.floor(run.aura / 50) * 9 + (run.gliding ? 26 : 0) + (run.wall ? 30 : 0) : 0
    this.owed += trail * dt
    while (this.owed >= 1) {
      this.owed -= 1
      this.throw(1, () => ({ at: here(run.wall ? 0.1 : 0.8, 0.45), go: new THREE.Vector3(about(0.5), 0.6 + Math.random(), along * 0.3), colour: run.wall ? ink('#fff0a6') : aura, size: 0.14, life: 0.55, heavy: 0 }))
    }

    this.sparks = this.sparks.filter((one) => (one.age += dt) < one.life)
    this.sparks.forEach((one, n) => {
      one.go.y -= one.heavy * dt
      one.at.addScaledVector(one.go, dt)
      const left = 1 - one.age / one.life
      this.at.setXYZ(n, one.at.x, one.at.y, one.at.z)
      this.colour.setXYZW(n, one.colour.r, one.colour.g, one.colour.b, left)
      this.size.setX(n, one.size * (0.4 + left * 0.6))
    })
    this.geometry.setDrawRange(0, this.sparks.length)
    this.at.needsUpdate = this.colour.needsUpdate = this.size.needsUpdate = true
  }

  /** Points are measured in pixels, so somebody has to say how many there are. */
  measure(tall: number, camera: THREE.PerspectiveCamera): void {
    this.material.uniforms.uTall.value = tall / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
  }

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
  }
}
