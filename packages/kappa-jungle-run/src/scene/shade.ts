import * as THREE from 'three'
import { middleAt, standsAt, topAt } from '../course'
import type { Piece, View } from './view'

/**
 * His shadow, straight down.
 *
 * Not lighting but information: in the air it is the only thing that says
 * where he would come down, so it is drawn darker than a shadow has any
 * business being, and there is none when there is nothing under him.
 */
export class Shade implements Piece {
  readonly object: THREE.Mesh
  private material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    uniforms: { uDark: { value: 0 }, uAloft: { value: 0 }, uAura: { value: new THREE.Color() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uDark, uAloft;
      uniform vec3 uAura;
      varying vec2 vUv;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float ring = smoothstep(0.72, 0.8, r) * smoothstep(0.95, 0.86, r) * uAloft;
        gl_FragColor = vec4(uAura * ring, max(smoothstep(0.78, 0.1, r) * 0.62, ring * 0.7) * uDark);
        #include <colorspace_fragment>
      }`,
  })

  constructor() {
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), this.material)
    this.object.renderOrder = 3
  }
  update({ run, s, x, y, aura }: View): void {
    let top = -Infinity
    let slope = 0
    for (const slab of run.course.slabs) {
      if (s < slab.s0 || s > slab.s1 || Math.abs(x - middleAt(slab, run.t)) > slab.half + 0.3 || !standsAt(slab, run.t)) continue
      const at = topAt(slab, s)
      if (at > y + 0.4 || at < top) continue
      top = at
      slope = Math.atan2(slab.rise, slab.s1 - slab.s0)
    }
    this.object.visible = top > -Infinity
    if (!this.object.visible) return
    const high = Math.max(0, y - top)
    this.object.position.set(x, top + 0.05, -s)
    this.object.rotation.x = slope
    this.object.scale.setScalar(1 + Math.min(0.5, high * 0.06))
    this.material.uniforms.uDark.value = 1 / (1 + high * 0.07)
    this.material.uniforms.uAura.value.copy(aura)
    // The ring says "you would land here", which nobody on the ground is asking.
    this.material.uniforms.uAloft.value = Math.min(1, high)
  }
  dispose(): void {
    this.object.geometry.dispose()
    this.material.dispose()
  }
}
