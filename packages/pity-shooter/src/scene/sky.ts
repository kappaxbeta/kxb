import * as THREE from 'three'
import type { Island } from '../world'
import { color, LIGHTS, time } from './palette'
import { free, type Piece } from './stage'

/**
 * Everything that is not the island: the sky, its striped sun, and far below
 * the grid that all Pity games eventually stand on.
 */

const VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    vec4 at = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = at.xyww;
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  uniform vec3 uLine;
  varying vec3 vWay;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 way = normalize(vWay);
    float up = way.y;
    vec3 col = mix(uHorizon, uZenith, smoothstep(-0.02, 0.5, up));
    col = mix(col, uHorizon * 0.35, smoothstep(0.0, -0.5, up));

    // Stars, twinkling out near the horizon.
    vec3 cell = floor(way * 150.0);
    float star = step(0.9975, hash(cell));
    col += star * smoothstep(0.08, 0.45, up) * (0.5 + 0.5 * sin(uTime * 2.0 + hash(cell + 3.0) * 40.0));

    // The sun, cut by bars that sink through it.
    vec3 toSun = normalize(vec3(-0.5, 0.2, -0.6));
    float d = distance(way, toSun);
    float disc = smoothstep(0.235, 0.228, d);
    float fall = (way.y - toSun.y) / 0.23;
    float bars = step(fall * 0.5 + 0.5, 0.62) * step(0.55 + fall * 0.35, fract(fall * 5.0 - uTime * 0.12));
    vec3 face = mix(uLine, uSun, smoothstep(-0.9, 0.7, fall));
    col = mix(col, face * 0.95, disc * (1.0 - bars));
    col += uSun * exp(-d * 5.5) * 0.28;

    // Slow curtains.
    float curtain = sin(way.x * 7.0 + uTime * 0.11 + sin(way.z * 5.0 - uTime * 0.07) * 1.6);
    col += uLine * smoothstep(0.55, 1.0, curtain) * smoothstep(0.12, 0.4, up) * smoothstep(0.85, 0.45, up) * 0.065;
    gl_FragColor = vec4(col, 1.0);
  }
`

const DEEP = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLine;
  uniform vec3 uHorizon;
  varying vec2 vAt;
  void main() {
    vec2 g = vAt / 12.0 + vec2(0.0, uTime * 0.08);
    vec2 w = max(fwidth(g), vec2(1e-5));
    vec2 near = abs(fract(g - 0.5) - 0.5);
    float line = max(1.0 - smoothstep(0.0, w.x * 1.4, near.x), 1.0 - smoothstep(0.0, w.y * 1.4, near.y));
    float far = length(vAt);
    float fade = exp(-far * far * 0.000022);
    gl_FragColor = vec4(mix(uHorizon * 0.35, uLine, line * 0.7), fade * (0.25 + line * 0.55));
  }
`

export function makeSky(island: Island): Piece {
  const mood = LIGHTS[island.mood]
  const object = new THREE.Group()
  const dome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 4),
    new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: time,
        uZenith: { value: color(mood.zenith) },
        uHorizon: { value: color(mood.horizon) },
        uSun: { value: color(mood.sun) },
        uLine: { value: color(mood.low) },
      },
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = -2
  const deep = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vAt;
        void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: DEEP,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: time, uLine: { value: color(mood.low) }, uHorizon: { value: color(mood.horizon) } },
    }),
  )
  deep.position.y = -26
  deep.renderOrder = -1
  object.add(dome, deep)
  return { object, dispose: () => free(object) }
}
