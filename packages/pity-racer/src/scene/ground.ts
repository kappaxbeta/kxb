import * as THREE from 'three'
import { seeded } from '../track'
import { MOOD_GLSL, moodUniforms } from './palette'
import { scrap, type MakePiece } from './stage'

/** The floor of the world: an endless neon grid with the sun lying in it, and mountains all round the edge. */

const middleOf = (at: readonly (readonly [number, number, number])[]) => {
  const sum = at.reduce((total, p) => [total[0] + p[0], total[1] + p[2]], [0, 0])
  return [sum[0] / at.length, sum[1] / at.length] as const
}

export const makeGround: MakePiece = ({ mood, road, seed }) => {
  const object = new THREE.Group()
  const [cx, cz] = middleOf(road.at)

  const grid = new THREE.ShaderMaterial({
    uniforms: moodUniforms(mood),
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${MOOD_GLSL}
      varying vec3 vWorld;
      float lines(vec2 p, float wide) {
        vec2 w = max(fwidth(p), vec2(1e-5));
        vec2 d = abs(fract(p - 0.5) - 0.5);
        // Never thinner than a pixel, and fainter instead: the far end of a grid is otherwise all sparkle.
        vec2 a = smoothstep(w * 1.4 + wide, vec2(wide), d) * min(vec2(1.0), (wide * 2.0 + 0.02) / w + 0.12);
        return max(a.x, a.y);
      }
      void main() {
        vec3 toEye = cameraPosition - vWorld;
        vec3 dir = -normalize(toEye);
        vec3 col = uZenith * 0.5;
        vec3 mirror = vec3(dir.x, -dir.y, dir.z);
        // Wet floor: the sky again, upside down, and the sun as a long broken streak.
        col += skyAt(mirror) * 0.22 * pow(max(0.0, 1.0 - abs(dir.y)), 3.0);
        float ripple = sin(vWorld.z * 0.35 + uTime * 0.8) * 0.02 + sin(vWorld.z * 0.11 - uTime * 0.5) * 0.03;
        float streak = smoothstep(0.24, 0.0, abs(mirror.x + ripple)) * step(mirror.z, 0.0) * smoothstep(0.42, 0.05, mirror.y);
        col += mix(uSunLow, uSunTop, 0.35) * streak * 0.5 * (0.6 + 0.4 * sin(vWorld.z * 0.6 + uTime));
        float pulse = 0.75 + 0.6 * smoothstep(0.93, 1.0, sin(length(vWorld.xz - vec2(${cx.toFixed(1)}, ${cz.toFixed(1)})) * 0.018 - uTime * 0.9));
        col += uGrid * lines(vWorld.xz / 16.0, 0.012) * 1.25 * pulse;
        gl_FragColor = vec4(fadeOut(col, toEye, 250.0, 1150.0), 1.0);
      }
    `,
  })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), grid)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(cx, 0, cz)
  object.add(floor, mountains(cx, cz, seed, mood))
  return { object, dispose: () => scrap(object) }
}

/** Two dozen rows of triangles with their edges lit, low toward the sun so it can be seen setting. */
function mountains(cx: number, cz: number, seed: number, mood: Parameters<typeof moodUniforms>[0]): THREE.Mesh {
  const random = seeded(seed + 555)
  const around = 120
  const rows = 6
  const height = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: around }, () => (row === 0 || row === rows ? 0 : (0.35 + random() * 0.9) * [0, 40, 95, 150, 120, 60][row])),
  )
  const point = (row: number, turn: number): [number, number, number] => {
    const index = ((turn % around) + around) % around
    const angle = (index / around) * Math.PI * 2
    const reach = 720 + row * 85
    // The sun is at -z, and what is in front of it keeps its head down.
    const open = 1 - Math.max(0, Math.cos(angle + Math.PI / 2)) ** 6 * 0.86
    return [cx + Math.cos(angle) * reach, height[row][index] * open - 1, cz + Math.sin(angle) * reach]
  }
  const at: number[] = []
  const corner: number[] = []
  const put = (...three: [number, number, number][]) => {
    for (const p of three) at.push(...p)
    corner.push(1, 0, 0, 0, 1, 0, 0, 0, 1)
  }
  for (let row = 0; row < rows; row += 1) {
    for (let turn = 0; turn < around; turn += 1) {
      put(point(row, turn), point(row + 1, turn), point(row, turn + 1))
      put(point(row + 1, turn), point(row + 1, turn + 1), point(row, turn + 1))
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  geometry.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 3))
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: moodUniforms(mood),
    vertexShader: /* glsl */ `
      attribute vec3 corner;
      varying vec3 vCorner;
      varying vec3 vWorld;
      void main() {
        vCorner = corner;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${MOOD_GLSL}
      varying vec3 vCorner;
      varying vec3 vWorld;
      void main() {
        vec3 w = max(fwidth(vCorner), vec3(1e-5));
        vec3 e = smoothstep(vec3(0.0), w * 1.3, vCorner);
        float edge = 1.0 - min(e.x, min(e.y, e.z));
        float high = clamp(vWorld.y / 170.0, 0.0, 1.0);
        vec3 col = mix(uHaze * 0.16, uZenith, 0.35 + high * 0.6);
        col += mix(uGrid, uRight, high) * edge * 0.75;
        gl_FragColor = vec4(fadeOut(col, cameraPosition - vWorld, 500.0, 2100.0), 1.0);
      }
    `,
  })
  return new THREE.Mesh(geometry, material)
}
