import * as THREE from 'three'
import { bend, BEND_HEAD } from './bend'
import type { Piece, View } from './view'

const MOST = 160

/**
 * The aura balls, all in one draw.
 *
 * Each is a square that always faces the camera with a ball painted on it: a
 * bright core, a swirl, and a halo that adds itself to whatever is behind.
 */
export class Orbs implements Piece {
  readonly object: THREE.Mesh
  private geometry = new THREE.InstancedBufferGeometry()
  private place = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  private material: THREE.ShaderMaterial

  constructor() {
    const square = new THREE.PlaneGeometry(2, 2)
    this.geometry.index = square.index
    this.geometry.setAttribute('position', square.getAttribute('position'))
    this.place.setUsage(THREE.DynamicDrawUsage)
    this.geometry.setAttribute('place', this.place)
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...bend, uAura: { value: new THREE.Color() } },
      vertexShader: /* glsl */ `
        ${BEND_HEAD}
        uniform float uTime;
        attribute vec4 place;
        varying vec2 vAt;
        varying float vSeed, vFar;
        void main() {
          vAt = position.xy;
          vSeed = fract(place.z * 0.137 + place.x);
          vec3 centre = place.xyz;
          centre.y += sin(uTime * 2.6 + vSeed * 6.3) * 0.08;
          vec4 view = viewMatrix * bent(vec4(centre, 1.0));
          vFar = -view.z;
          view.xy += position.xy * place.w * (1.0 + 0.05 * sin(uTime * 5.0 + vSeed * 20.0));
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uAura;
        uniform float uTime, uGlow;
        varying vec2 vAt;
        varying float vSeed, vFar;
        void main() {
          float r = length(vAt) / 0.42;
          float ball = smoothstep(1.0, 0.93, r);
          float turn = atan(vAt.y, vAt.x);
          float swirl = 0.5 + 0.5 * sin(turn * 3.0 + r * 5.0 - uTime * 5.0 + vSeed * 9.0);
          vec3 deep = uAura * uAura * 0.9;
          vec3 skin = mix(uAura, deep, smoothstep(0.35, 1.0, r) * (0.35 + 0.65 * swirl));
          skin = mix(skin, vec3(1.0), smoothstep(0.62, 0.0, length(vAt / 0.42 - vec2(-0.22, 0.28))) * 0.95);
          skin += uAura * smoothstep(0.8, 1.0, r) * 0.5;
          float halo = pow(max(0.0, 1.0 - length(vAt)), 2.4) * (0.5 + uGlow * 0.3);
          float seen = exp(-vFar * 0.008);
          vec3 col = skin * ball + uAura * halo * (1.0 - ball);
          gl_FragColor = vec4(col * seen, ball * seen);
          #include <colorspace_fragment>
        }`,
    })
    this.object = new THREE.Mesh(this.geometry, this.material)
    this.object.frustumCulled = false
    this.object.renderOrder = 5
  }

  update({ run, s, aura }: View): void {
    let count = 0
    for (const orb of run.course.orbs) {
      if (orb.taken || orb.s < s - 6 || orb.s > s + 140 || count >= MOST) continue
      this.place.setXYZW(count, orb.x, orb.y, -orb.s, orb.worth >= 10 ? 1.7 : orb.worth > 1 ? 1.3 : 0.86)
      count += 1
    }
    this.geometry.instanceCount = count
    this.place.needsUpdate = true
    this.material.uniforms.uAura.value.copy(aura)
  }

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
  }
}
