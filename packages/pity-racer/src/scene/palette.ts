import * as THREE from 'three'
import type { Mood } from '../track'

/** Twelve coats of paint, far enough apart to tell a pack of cars from each other at speed. */
export const PAINTS = ['#ff2fa0', '#27e8ff', '#ffd23d', '#8b5cff', '#3dffa2', '#ff6a3d', '#4d7dff', '#ff7bf0', '#c8ff3d', '#ff3d5a', '#7dfff0', '#d9d6ff'] as const
export const paintOf = (slot: number): string => PAINTS[((slot % PAINTS.length) + PAINTS.length) % PAINTS.length]

/** The clock every shader reads, wound once a frame in ./scene. */
export const time = { value: 0 }

/** The mood's colours, as uniforms any shader can spread into its own. */
export const moodUniforms = (mood: Mood) => ({
  uTime: time,
  uZenith: { value: new THREE.Color(mood.zenith) },
  uDusk: { value: new THREE.Color(mood.dusk) },
  uHaze: { value: new THREE.Color(mood.haze) },
  uSunTop: { value: new THREE.Color(mood.sunTop) },
  uSunLow: { value: new THREE.Color(mood.sunLow) },
  uLeft: { value: new THREE.Color(mood.left) },
  uRight: { value: new THREE.Color(mood.right) },
  uGrid: { value: new THREE.Color(mood.grid) },
})

/** Where the sun hangs. Everybody's sun is in the same place, like in the pictures. */
export const SUN = new THREE.Vector3(0, 0.13, -1).normalize()

export const MOOD_GLSL = /* glsl */ `
  uniform float uTime;
  uniform vec3 uZenith, uDusk, uHaze, uSunTop, uSunLow, uLeft, uRight, uGrid;
  const vec3 SUN = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)});

  /** The sky without its sun or stars: what haze fades to, and what chrome reflects. */
  vec3 skyAt(vec3 dir) {
    float h = dir.y;
    vec3 col = mix(uDusk, uZenith, smoothstep(0.02, 0.62, h));
    col = mix(uHaze * 0.85, col, smoothstep(-0.02, 0.2, h));
    float toSun = max(0.0, dot(normalize(vec3(dir.x, 0.0, dir.z) + 1e-5), vec3(0.0, 0.0, -1.0)));
    return col * (0.55 + 0.45 * toSun);
  }
  vec3 fadeOut(vec3 col, vec3 toEye, float from, float to) {
    float d = length(toEye);
    vec3 dir = -toEye / d;
    return mix(col, skyAt(vec3(dir.x, 0.03, dir.z)) * 0.8, smoothstep(from, to, d));
  }
  vec3 rainbow(float t) { return 0.55 + 0.45 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
`
