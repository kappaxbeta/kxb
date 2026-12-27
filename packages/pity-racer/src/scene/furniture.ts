import * as THREE from 'three'
import { PAD_LONG, PAD_WIDE, spotAt } from '../track'
import { time } from './palette'
import { scrap, stand, type MakePiece } from './stage'

/** Boosters and item boxes. The boosters are light in the road; the boxes hang over it and turn. */
export const makeFurniture: MakePiece = ({ mood, road, pads, boxes }) => {
  const object = new THREE.Group()
  const matrix = new THREE.Matrix4()

  const arrows = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uA: { value: new THREE.Color(mood.sunTop) }, uB: { value: new THREE.Color(mood.sunLow) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uA, uB;
      varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0;
        float v = fract(vUv.y * 3.0 + x * 0.55 - uTime * 2.6);
        float arrow = smoothstep(0.42, 0.5, v) * smoothstep(0.96, 0.88, v) * smoothstep(1.0, 0.9, x);
        float frame = smoothstep(0.9, 0.97, x);
        vec3 col = mix(uB, uA, vUv.y) * (arrow * 1.9 + frame * 1.2 + 0.14);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  // Uv's y runs the way you drive: a plane laid flat has its top at -z, and models face +z.
  const flat = new THREE.PlaneGeometry(PAD_WIDE, PAD_LONG, 1, 6).rotateX(-Math.PI / 2).rotateY(Math.PI)
  const strips = new THREE.InstancedMesh(flat, arrows, pads.length)
  pads.forEach((pad, index) => strips.setMatrixAt(index, stand(matrix, spotAt(road, pad.s, pad.x, 0.09))))
  strips.frustumCulled = false
  object.add(strips)

  const glass = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: time },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vHue;
      void main() {
        vUv = uv;
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vHue = position.y * 0.3 + position.x * 0.2 + float(gl_InstanceID) * 0.13;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vHue;
      void main() {
        vec2 d = abs(vUv - 0.5) * 2.0;
        float edge = smoothstep(0.84, 0.93, max(d.x, d.y));
        // A question mark, out of a hook and a dot.
        vec2 p = (vUv - vec2(0.5, 0.58)) * 5.0;
        float hook = smoothstep(0.24, 0.14, abs(length(p) - 0.72)) * step(-0.72, p.y + max(0.0, -p.x) * 2.4);
        float stem = smoothstep(0.2, 0.12, abs(p.x)) * step(-1.25, p.y) * step(p.y, -0.6);
        float dot_ = smoothstep(0.24, 0.14, length(p - vec2(0.0, -1.75)));
        vec3 bow = 0.55 + 0.45 * cos(6.2832 * (vHue + uTime * 0.4 + vec3(0.0, 0.33, 0.67)));
        gl_FragColor = vec4(bow * (edge * 1.6 + 0.14) + vec3(1.0) * max(hook, max(stem, dot_)) * 0.9, 1.0);
      }
    `,
  })
  const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), glass, boxes.length)
  cubes.frustumCulled = false
  object.add(cubes)
  const size = boxes.map(() => 1)
  const homes = boxes.map((box) => spotAt(road, box.s, box.x, 1.55))

  return {
    object,
    update(_stage, race, dt) {
      homes.forEach((spot, index) => {
        const want = (race.boxBack[index] ?? 0) > race.time ? 0.001 : 1
        size[index] += (want - size[index]) * Math.min(1, dt * (want < 0.5 ? 26 : 7))
        cubes.setMatrixAt(index, stand(matrix, spot, time.value * 1.3 + index, size[index]))
      })
      cubes.instanceMatrix.needsUpdate = true
    },
    dispose: () => scrap(object),
  }
}
