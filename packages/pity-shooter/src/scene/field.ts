import * as THREE from 'three'
import { RIM, type Island } from '../world'
import { color, LIGHTS, time } from './palette'
import { free, type Piece } from './stage'

/** The fence round the island. Hexagons of light, there only as you come up to them. */
export function makeField(island: Island): Piece {
  const object = new THREE.Mesh(
    new THREE.CylinderGeometry(RIM + 0.7, RIM + 0.7, 26, 96, 1, true),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: time, uLine: { value: color(LIGHTS[island.mood].high) } },
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uLine;
        varying vec3 vWorld;
        varying vec2 vUv;
        float hex(vec2 p) {
          p = abs(p);
          return max(dot(p, vec2(0.5, 0.8660254)), p.x);
        }
        void main() {
          float far = distance(vWorld, cameraPosition);
          // Strongest a few steps away: right up against it, it would be all you could see.
          float near = (1.0 - smoothstep(4.0, 13.0, far)) * smoothstep(0.2, 3.2, far);
          if (near <= 0.0) discard;
          vec2 at = vec2(vUv.x * 340.0, vWorld.y * 1.27);
          vec2 r = vec2(1.0, 1.7320508);
          vec2 a = mod(at, r) - r * 0.5;
          vec2 b = mod(at - r * 0.5, r) - r * 0.5;
          float edge = 0.5 - hex(dot(a, a) < dot(b, b) ? a : b);
          float line = 1.0 - smoothstep(0.0, 0.07, edge);
          float pulse = 0.7 + 0.3 * sin(uTime * 4.0 - vWorld.y * 1.5);
          gl_FragColor = vec4(uLine, near * near * (0.04 + line * 0.42 * pulse));
        }
      `,
    }),
  )
  object.position.y = (island.ground.low + island.ground.high) / 2 + 3
  return { object, dispose: () => free(object) }
}
