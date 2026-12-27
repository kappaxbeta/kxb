import * as THREE from 'three'
import { CELLS, HALF, RIM, type Island } from '../world'
import { color, LIGHTS, time } from './palette'
import { free, type Piece } from './stage'

/**
 * The island, drawn as the map of itself.
 *
 * Contour lines at every metre and brighter ones at every fifth, coloured from
 * low to high, over rock that is only just not black. It is the prettiest way
 * to draw a hill and also the most useful: you can see from across the island
 * which way is up.
 *
 * Two things move over it. It *grows* - when an island is new, the ground
 * rises in a ring running out from the middle. And it *answers*: every blast
 * and every death sends a ripple of light along the lines.
 */

const RIPPLES = 8

const VERTEX = /* glsl */ `
  uniform float uGrown;
  uniform float uLow;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vEdge;
  varying float vHeight;
  void main() {
    vec3 at = position;
    float far = length(at.xz);
    float up = smoothstep(0.0, 14.0, uGrown - far);
    float over = 1.0 + 0.35 * sin(up * 3.14159) * (1.0 - up);
    vHeight = at.y;
    at.y = mix(uLow - 9.0, at.y * over, up);
    vEdge = up * (1.0 - up) * 4.0;
    vWorld = at;
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLow;
  uniform float uHigh;
  uniform vec3 uRock;
  uniform vec3 uLowLine;
  uniform vec3 uHighLine;
  uniform vec3 uFog;
  uniform vec3 uSun;
  uniform vec4 uRipples[${RIPPLES}];
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vEdge;
  varying float vHeight;

  float line(float at, float every, float width) {
    float v = at / every;
    float edge = max(fwidth(v), 1e-5);
    float near = abs(fract(v - 0.5) - 0.5);
    // Past the point where lines would touch, fade to their average instead of to noise.
    float thin = 1.0 - smoothstep(0.25, 0.6, edge);
    return (1.0 - smoothstep(edge * width, edge * (width + 1.0), near)) * thin;
  }

  void main() {
    vec3 n = normalize(vNormal + vec3(0.0, 1e-6, 0.0));
    float far = length(vWorld - cameraPosition);
    float t = clamp((vHeight - uLow) / max(1.0, uHigh - uLow), 0.0, 1.0);
    vec3 ink = mix(uLowLine, uHighLine, smoothstep(0.1, 0.9, t));

    float sun = max(0.0, dot(n, normalize(vec3(-0.5, 0.62, -0.6))));
    float steep = 1.0 - n.y;
    vec3 col = uRock * (0.8 + 0.9 * sun) + ink * 0.035 * t;
    col += uSun * pow(sun, 3.0) * 0.05;
    col = mix(col, uRock * 0.62, smoothstep(0.28, 0.6, steep));

    float minor = line(vHeight, 1.0, 0.35);
    float major = line(vHeight, 5.0, 0.9);
    col += ink * (minor * 0.34 + major * 1.0);
    float grid = max(line(vWorld.x, 8.0, 0.2), line(vWorld.z, 8.0, 0.2));
    col += ink * grid * 0.1;

    for (int i = 0; i < ${RIPPLES}; i++) {
      vec4 ripple = uRipples[i];
      if (ripple.w <= 0.0) continue;
      float out_ = distance(vWorld.xz, ripple.xy) - ripple.z * 26.0;
      float wave = exp(-out_ * out_ * 0.22) * (1.0 - ripple.z) * ripple.w;
      col += ink * wave * (0.25 + 1.6 * minor + 1.4 * major);
    }

    col += ink * vEdge * (0.35 + 1.8 * minor);
    float edge = smoothstep(${(RIM - 1.2).toFixed(1)}, ${RIM.toFixed(1)}, length(vWorld.xz));
    col += ink * edge * 0.4 * (0.7 + 0.3 * sin(uTime * 2.0 + atan(vWorld.x, vWorld.z) * 24.0));
    col = mix(col, uFog, 1.0 - exp(-far * far * 0.00011));
    gl_FragColor = vec4(col, 1.0);
  }
`

/** How fast the ring runs out, metres a second. */
const GROWTH = 46

export function makeGround(island: Island): Piece {
  const row = CELLS + 1
  const positions = new Float32Array(row * row * 3)
  island.ground.heights.forEach((height, at) => {
    positions[at * 3] = (at % row) - HALF
    positions[at * 3 + 1] = height
    positions[at * 3 + 2] = Math.floor(at / row) - HALF
  })
  const index: number[] = []
  for (let z = 0; z < CELLS; z += 1) {
    for (let x = 0; x < CELLS; x += 1) {
      if (Math.hypot(x + 0.5 - HALF, z + 0.5 - HALF) > RIM + 9) continue
      const here = z * row + x
      // The same diagonal ../world/ground reads: right to below.
      index.push(here, here + row, here + 1, here + 1, here + row, here + row + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()

  const mood = LIGHTS[island.mood]
  const ripples = Array.from({ length: RIPPLES }, () => new THREE.Vector4())
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uTime: time,
      uGrown: { value: 0 },
      uLow: { value: island.ground.low },
      uHigh: { value: island.ground.high },
      uRock: { value: color(mood.rock) },
      uLowLine: { value: color(mood.low) },
      uHighLine: { value: color(mood.high) },
      uFog: { value: color(mood.horizon) },
      uSun: { value: color(mood.sun) },
      uRipples: { value: ripples },
    },
  })
  const object = new THREE.Mesh(geometry, material)
  object.frustumCulled = false
  let next = 0
  const ripple = (x: number, z: number, strength: number) => {
    ripples[next].set(x, z, 0, strength)
    next = (next + 1) % RIPPLES
  }

  return {
    object,
    update(stage, dt) {
      material.uniforms.uGrown.value = Math.min(120, material.uniforms.uGrown.value + dt * GROWTH)
      for (const one of ripples) if (one.w > 0 && (one.z += dt * 0.75) >= 1) one.w = 0
      const { fighters } = stage.session.match
      for (const cue of stage.cues) {
        if (cue.type === 'blast') ripple(cue.at.x, cue.at.z, cue.strong ? 1.6 : 1)
        else if (cue.type === 'died' || cue.type === 'arrived') {
          const at = fighters.get(cue.who)?.body
          if (at) ripple(at.x, at.z, cue.type === 'died' ? 1 : 0.45)
        }
      }
    },
    dispose: () => free(object),
  }
}
