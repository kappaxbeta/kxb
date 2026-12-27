import * as THREE from 'three'
import { REGION_LONG } from '../course'
import { bend, BEND_HEAD, paintedMaterial } from './bend'
import { gate } from './plants'
import type { Piece, View } from './view'

/**
 * Marks on the way: a temple gate where one part of the jungle becomes the
 * next, and a curtain of light where the best run so far ended.
 */
export class Gates implements Piece {
  readonly object = new THREE.Group()
  /** How far the best run got. 0 is no best run. */
  best = 0
  private stone = paintedMaterial()
  private gates = [0, 1].map(() => new THREE.Mesh(gate(), this.stone))
  private light = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { ...bend, uAura: { value: new THREE.Color() } },
    vertexShader: `${BEND_HEAD} varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * bent(modelMatrix * vec4(position, 1.0)); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAura;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float line = 0.5 + 0.5 * sin(vUv.x * 90.0 + sin(vUv.y * 9.0 - uTime * 3.0) * 2.0);
        float edge = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
        float side = smoothstep(0.05, 0.0, min(vUv.x, 1.0 - vUv.x));
        float fade = smoothstep(1.0, 0.15, vUv.y);
        gl_FragColor = vec4(uAura * (line * 0.22 * edge + side * 0.9) * fade, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  private curtain = new THREE.Mesh(new THREE.PlaneGeometry(13, 24), this.light)

  constructor() {
    for (const one of [...this.gates, this.curtain]) {
      one.frustumCulled = false
      this.object.add(one)
    }
    this.curtain.renderOrder = 4
  }
  update({ s, aura }: View): void {
    const next = Math.max(1, Math.ceil((s - 20) / REGION_LONG))
    this.gates.forEach((one, n) => one.position.set(0, -3, -(next + n) * REGION_LONG))
    this.curtain.visible = this.best > 40 && this.best > s - 5 && this.best < s + 170
    this.curtain.position.set(0, 8, -this.best)
    this.light.uniforms.uAura.value.copy(aura)
  }
  dispose(): void {
    for (const one of this.gates) one.geometry.dispose()
    this.curtain.geometry.dispose()
    this.stone.dispose()
    this.light.dispose()
  }
}
