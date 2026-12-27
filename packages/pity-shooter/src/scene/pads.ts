import * as THREE from 'three'
import type { Island } from '../world'
import { color, LIGHTS, time } from './palette'
import { free, type Piece } from './stage'

/** Jump pads: rings of light that never stop leaving the ground. */
export function makePads(island: Island): Piece {
  const object = new THREE.Group()
  const { high } = LIGHTS[island.mood]
  const disc = new THREE.CircleGeometry(1.3, 36).rotateX(-Math.PI / 2)
  const face = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: time, uColor: { value: color(high) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        float rings = smoothstep(0.55, 0.95, fract(r * 3.0 - uTime * 1.6));
        float rim = smoothstep(0.86, 0.9, r) * step(r, 0.99);
        gl_FragColor = vec4(uColor * (0.25 + rings * 0.8 + rim * 1.3), (0.25 + rings * 0.6 + rim) * step(r, 1.0));
      }
    `,
  })
  const hoop = new THREE.TorusGeometry(1.1, 0.035, 5, 32).rotateX(Math.PI / 2)
  const hoops: THREE.Mesh[] = []
  for (const pad of island.pads) {
    const base = new THREE.Mesh(disc, face)
    base.position.set(pad.x, pad.y + 0.12, pad.z)
    object.add(base)
    for (let index = 0; index < 3; index += 1) {
      const material = new THREE.MeshBasicMaterial({ color: color(high, 1.2), transparent: true, toneMapped: false, depthWrite: false })
      const ring = new THREE.Mesh(hoop, material)
      ring.position.set(pad.x, pad.y, pad.z)
      ring.userData = { y: pad.y, phase: index / 3 }
      hoops.push(ring)
      object.add(ring)
    }
  }
  return {
    object,
    update() {
      for (const ring of hoops) {
        const up = (time.value * 0.7 + (ring.userData.phase as number)) % 1
        ring.position.y = (ring.userData.y as number) + 0.2 + up * 2.6
        ring.scale.setScalar(1 - up * 0.45)
        ;(ring.material as THREE.MeshBasicMaterial).opacity = (1 - up) * 0.8
      }
    },
    dispose: () => free(object),
  }
}
