import * as THREE from 'three'
import { MOOD_GLSL, moodUniforms } from './palette'
import { scrap, type MakePiece } from './stage'

/**
 * The road: a ribbon of black glass with a neon tube down each side.
 *
 * One strip of triangles across the whole lap, coloured entirely in the shader
 * from two numbers - how far along, how far across. In a looping or a corkscrew
 * it turns into a rainbow, partly for joy and partly because upside down you
 * want to be told which piece of the picture you are standing on.
 */

const ACROSS = 8

type Side = { from: [number, number]; to: [number, number]; part: number }

export const makeRoad: MakePiece = ({ mood, road, width }) => {
  const half = width / 2
  // Cross-section, as strips from one (across, up) to another. `part`: 0 tarmac, 1 left tube, 2 right tube, 3 belly.
  const sides: Side[] = [
    // Several strips wide: where the road twists, one wide triangle would put a kink in every line painted on it.
    ...Array.from({ length: ACROSS }, (_, n): Side => ({
      from: [-half + (n / ACROSS) * width, 0],
      to: [-half + ((n + 1) / ACROSS) * width, 0],
      part: 0,
    })),
    { from: [-half - 0.05, -0.55], to: [-half - 0.05, 0.85], part: 1 },
    { from: [half + 0.05, 0.85], to: [half + 0.05, -0.55], part: 2 },
    { from: [half, -0.55], to: [-half, -0.55], part: 3 },
  ]
  const rows = road.count + 1
  const at: number[] = []
  const place: number[] = []
  const extra: number[] = []
  const index: number[] = []
  for (const { from, to, part } of sides) {
    const first = at.length / 3
    for (let row = 0; row < rows; row += 1) {
      const n = row % road.count
      const p = road.at[n]
      for (const [end, [x, y]] of [from, to].entries()) {
        at.push(...([0, 1, 2] as const).map((axis) => p[axis] + road.right[n][axis] * x + road.up[n][axis] * y))
        place.push(x, row * road.step)
        extra.push(part, end, road.stunt[n] ? 1 : 0)
      }
      if (row === 0) continue
      const b = first + row * 2
      index.push(b - 2, b - 1, b, b, b - 1, b + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  geometry.setAttribute('place', new THREE.Float32BufferAttribute(place, 2))
  geometry.setAttribute('extra', new THREE.Float32BufferAttribute(extra, 3))
  geometry.setIndex(index)

  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: moodUniforms(mood),
    vertexShader: /* glsl */ `
      attribute vec2 place;
      attribute vec3 extra;
      varying vec2 vPlace;
      varying vec3 vExtra;
      varying vec3 vWorld;
      void main() {
        vPlace = place;
        vExtra = extra;
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${MOOD_GLSL}
      #define HALF ${half.toFixed(2)}
      varying vec2 vPlace;
      varying vec3 vExtra;
      varying vec3 vWorld;
      float line(float d, float wide) {
        float w = max(fwidth(d), 1e-5);
        return smoothstep(wide + w, wide - w * 0.2, abs(d)) * min(1.0, wide * 2.0 / w);
      }
      void main() {
        float x = vPlace.x;
        float s = vPlace.y;
        float part = vExtra.x;
        float stunt = vExtra.z;
        vec3 toEye = cameraPosition - vWorld;
        vec3 dir = -normalize(toEye);
        vec3 bow = rainbow(s * 0.012 - uTime * 0.35);
        vec3 col;
        if (part < 0.5) {
          // Edge-on, the two slopes line up and their cross is nothing: normalising that is a NaN, and
          // bloom spreads one NaN over the whole picture as a black frame.
          vec3 slope = cross(dFdx(vWorld), dFdy(vWorld));
          vec3 n = slope / max(length(slope), 1e-9);
          if (dot(n, dir) > 0.0) n = -n;
          float gloss = pow(clamp(1.0 - dot(n, -dir), 0.0, 1.0), 4.0);
          col = uZenith * 0.7 + vec3(0.012, 0.008, 0.03);
          col += skyAt(reflect(dir, n)) * (0.05 + 0.5 * gloss) * (1.0 - stunt * 0.8);
          // Tiles, dashes between the lanes, and a wash of colour in from each side.
          col += mix(uGrid, bow, stunt) * max(line(fract(s / 6.0) - 0.5, 0.008), line(fract(x / 2.6667 + 0.5) - 0.5, 0.01)) * (0.22 + stunt * 0.35);
          float dash = step(0.55, fract(s / 9.0));
          col += vec3(1.0, 0.95, 1.0) * dash * (line(x - 2.6667, 0.07) + line(x + 2.6667, 0.07)) * 0.55;
          col += mix(uLeft, bow, stunt) * smoothstep(-HALF + 3.2, -HALF, x) * 0.30;
          col += mix(uRight, bow, stunt) * smoothstep(HALF - 3.2, HALF, x) * 0.30;
          // Bands of colour in a stunt, running the way you are.
          col += bow * stunt * (0.10 + 0.22 * smoothstep(0.35, 0.5, abs(fract(s / 24.0 - uTime * 0.5) - 0.5)));
          // A bar of light running ahead of the field, the way runway lights do.
          col += mix(uRight, bow, stunt) * smoothstep(0.985, 1.0, fract(s / 130.0 - uTime * 0.55)) * 0.35;
          // The line.
          if (s < 3.2) col = mix(col, vec3(step(0.5, fract(floor(x / 0.8) * 0.5 + floor(s / 0.8) * 0.5))) * 0.62 + 0.02, 0.92);
        } else if (part < 2.5) {
          float up = part < 1.5 ? vExtra.y : 1.0 - vExtra.y;
          vec3 neon = mix(part < 1.5 ? uLeft : uRight, bow, stunt * 0.8);
          float top = smoothstep(0.80, 0.93, up);
          float run = 0.85 + 0.35 * sin(s * 0.09 - uTime * 7.0);
          col = neon * (0.10 + up * up * 0.28) * run + neon * top * 1.25 + vec3(1.0) * top * 0.1;
        } else {
          float rib = line(fract(s / 6.0) - 0.5, 0.03);
          col = uZenith * 0.45 + mix(uGrid, bow, stunt) * (rib * 0.5 + 0.03) + mix(uLeft, uRight, x / HALF * 0.5 + 0.5) * smoothstep(HALF - 1.2, HALF, abs(x)) * 0.35;
        }
        gl_FragColor = vec4(fadeOut(col, toEye, 240.0, 1300.0), 1.0);
      }
    `,
  })
  const object = new THREE.Mesh(geometry, material)
  object.frustumCulled = false
  return { object, dispose: () => scrap(object) }
}
