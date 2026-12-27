import * as THREE from 'three'

/**
 * The village is flat, and this is why it does not look it.
 *
 * Every outdoor vertex is rolled onto a globe on its way to the screen: what is
 * north or south of you goes round a cylinder, so far trees lean away and sink
 * behind a horizon, and what is to either side drops off a little too. The
 * rules never hear about it. Where you stand the bend is nothing, so the tile
 * in front of you is where it looks, which is the only place anybody acts.
 *
 * One set of uniforms for every material, so the whole world turns together and
 * a room can switch it off by writing one zero.
 */
export const bend = {
  /** The point the world is rolled round: where the camera looks. */
  uFocus: { value: new THREE.Vector3() },
  /** One over the globe's radius, in tiles. Zero indoors. */
  uCurve: { value: 0 },
  /** How fast the sides fall away. */
  uSide: { value: 0 },
  uTime: { value: 0 },
}

/** The globe outside. Twenty-six tiles is small enough to see and big enough to walk on. */
export const CURVE = 1 / 26
export const SIDE = 0.0042

export const BEND_HEAD = /* glsl */ `
  uniform vec3 uFocus;
  uniform float uCurve;
  uniform float uSide;
  vec4 bent(vec4 at) {
    if (uCurve <= 0.0) return at;
    vec2 from = at.xz - uFocus.xz;
    float round = from.y * uCurve;
    float high = 1.0 / uCurve + at.y;
    at.z = uFocus.z + sin(round) * high;
    at.y = cos(round) * high - 1.0 / uCurve - uSide * from.x * from.x;
    return at;
  }
`

/**
 * A window onto yourself.
 *
 * The camera looks from the south and never turns, so anything tall to the
 * south of you - your own house, a tree you planted - would stand between you
 * and it. Whatever does is thinned out in a round patch over you, the way a
 * crowd parts: nothing is ever hidden behind a roof, and nothing has to be
 * built with that in mind.
 */
export const hole = {
  /** Where you are on the screen, -1 to 1 each way, and how far from the camera. */
  uHole: { value: new THREE.Vector3(0, 0, 1e6) },
  /** How big the patch is, across and up, in the same measure. */
  uHoleSize: { value: new THREE.Vector2(0.2, 0.3) },
}

const HOLE_FRAGMENT = /* glsl */ `
  #include <clipping_planes_fragment>
  if (vEyeDepth < uHole.z - 1.1) {
    vec2 off = (vHere.xy / vHere.w - uHole.xy) / uHoleSize;
    float open = 1.0 - smoothstep(0.55, 1.0, length(off));
    // Thinned out a dot at a time rather than faded, so it costs no blending and sorts with everything else.
    if (open > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  }
`

const PROJECT = /* glsl */ `
  vec4 mvPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = viewMatrix * bent(modelMatrix * mvPosition);
  gl_Position = projectionMatrix * mvPosition;
  #ifdef SEE_THROUGH
    vEyeDepth = -mvPosition.z;
    vHere = gl_Position;
  #endif
`

/**
 * Makes one of three.js's own materials bend with the rest.
 *
 * `extra` is for a material that wants to do one more thing to its vertices
 * first - grass that moves - without growing a second copy of this function.
 */
export function bendable<T extends THREE.Material>(material: T, extra?: { head?: string; body?: string; seeThrough?: boolean }): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bend)
    const through = extra?.seeThrough ? '#define SEE_THROUGH\nvarying float vEyeDepth;\nvarying vec4 vHere;' : ''
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${through}\n${BEND_HEAD}\n${extra?.head ?? ''}`)
      .replace('#include <project_vertex>', `${extra?.body ?? ''}\n${PROJECT}`)
    if (!extra?.seeThrough) return
    Object.assign(shader.uniforms, hole)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uHole;\nuniform vec2 uHoleSize;\nvarying float vEyeDepth;\nvarying vec4 vHere;')
      .replace('#include <clipping_planes_fragment>', HOLE_FRAGMENT)
  }
  // Same program for every material built the same way, whichever instance asks first.
  material.customProgramCacheKey = () => `bent:${extra?.body ?? ''}:${extra?.seeThrough ? 'through' : ''}`
  return material
}

/** Where a flat point ends up, for the few things worked out by hand: a label over a head. */
export function bentPoint(at: THREE.Vector3): THREE.Vector3 {
  const curve = bend.uCurve.value
  if (curve <= 0) return at
  const focus = bend.uFocus.value
  const [dx, dz] = [at.x - focus.x, at.z - focus.z]
  const high = 1 / curve + at.y
  return at.set(at.x, Math.cos(dz * curve) * high - 1 / curve - bend.uSide.value * dx * dx, focus.z + Math.sin(dz * curve) * high)
}
