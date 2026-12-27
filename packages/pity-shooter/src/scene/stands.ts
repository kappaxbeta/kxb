import * as THREE from 'three'
import type { Island } from '../world'
import { glow, light } from './glow'
import { THINGS, time } from './palette'
import { thing } from './shapes'
import { free, type Piece } from './stage'

/**
 * The pickups: a thing turning over a ring, in a column of its own light.
 *
 * The column is what you navigate by. Its colour is the thing, and it goes out
 * when the thing is taken, so from a hilltop you can see what is worth running
 * to. While it is gone the ring fills back up like a clock.
 */

const beam = (hex: string) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uColor: { value: new THREE.Color(hex) }, uOn: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOn;
      varying vec2 vUv;
      void main() {
        // Clamped: at a triangle's edge this can dip below zero, and one NaN is a black screen after bloom.
        float up = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 2.2);
        float rise = 0.75 + 0.25 * sin(vUv.y * 30.0 - uTime * 5.0);
        gl_FragColor = vec4(uColor * up * rise * 0.42 * uOn, 1.0);
      }
    `,
  })

export function makeStands(island: Island): Piece {
  const object = new THREE.Group()
  const made = island.stands.map((stand) => {
    const hex = THINGS[stand.kind]
    const group = new THREE.Group()
    group.position.set(stand.x, stand.y, stand.z)
    const float = new THREE.Group()
    const skin = glow(hex, { fill: 0.75, rim: 1.2 })
    for (const part of thing(stand.kind)) float.add(new THREE.Mesh(part, skin))
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.84, 40).rotateX(-Math.PI / 2), light(hex, 1.1, 0.85))
    ring.position.y = 0.09
    const column = beam(hex)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.66, 5.5, 14, 1, true).translate(0, 2.75, 0), column)
    group.add(float, ring, shaft)
    object.add(group)
    return { stand, float, ring, column, shown: 1 }
  })

  return {
    object,
    update(stage, dt) {
      const { gone, now } = stage.session.match
      for (const one of made) {
        const away = Math.max(0, (gone[one.stand.id] ?? 0) - now)
        const here = away === 0
        // Pops back rather than fades: a thing that has returned is news.
        one.shown += ((here ? 1 : 0) - one.shown) * Math.min(1, dt * (here ? 9 : 16))
        const spin = time.value * 1.3 + one.stand.id
        one.float.visible = one.shown > 0.02
        one.float.position.y = 1.05 + Math.sin(spin * 1.4) * 0.12
        one.float.rotation.y = spin
        one.float.scale.setScalar(Math.max(0.001, one.shown) * (1 + (1 - one.shown) * 0.5))
        one.column.uniforms.uOn.value = one.shown
        const back = here ? 1 : 0.25 + 0.55 * Math.max(0, 1 - away / 20)
        one.ring.scale.setScalar(back)
      }
    },
    dispose: () => free(object),
  }
}
