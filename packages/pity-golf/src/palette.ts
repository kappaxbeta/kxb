import * as THREE from 'three'

/**
 * The colours, and the two bits of shader every neon surface shares.
 *
 * Vaporwave is a short list: hot pink, cyan, violet, a sunset orange, and a
 * near-black indigo to put them on. Each hole wears one of four colourways
 * of the same list (`tint`), so a round changes mood as it goes without ever
 * leaving the palette.
 *
 * Glow is not a material, it is brightness: anything over ~0.6 here is picked
 * up by the bloom pass (./bloom), so "how much does this glow" is "how far
 * past 1 is its colour". Keep floors dim and edges hot.
 */

export type Colourway = {
  edge: string
  grid: string
  contour: string
  base: string
  top: string
  warm: string
}

export const COLOURWAYS: Colourway[] = [
  {
    edge: '#ff3fd2',
    grid: '#7a4dff',
    contour: '#36e6ff',
    base: '#12062e',
    top: '#2a0c52',
    warm: '#ff9a3d',
  },
  {
    edge: '#36e6ff',
    grid: '#ff3fd2',
    contour: '#b06bff',
    base: '#071433',
    top: '#1b0d4a',
    warm: '#ff5f7a',
  },
  {
    edge: '#b06bff',
    grid: '#36e6ff',
    contour: '#ff7ad9',
    base: '#150630',
    top: '#33094a',
    warm: '#ffd23d',
  },
  {
    edge: '#ff9a3d',
    grid: '#ff3fd2',
    contour: '#5bffcf',
    base: '#1a0526',
    top: '#3a0a45',
    warm: '#36e6ff',
  },
]

export const SKY = {
  zenith: '#05011a',
  high: '#2b0a5e',
  horizon: '#ff3f9e',
  glow: '#ffae5c',
  sunTop: '#fff36b',
  sunBottom: '#ff2fa8',
}

/** The dark of anything solid standing on the floor: posts, windmill masts, the cup's throat. */
export const SOLID = '#160a30'

/** Distance fog, in the horizon's own colour so the far edge melts into the sunset. */
export const FOG = { color: '#3a0d55', near: 22, far: 150 }

/** One clock for every animated shader. */
export const neonTime = { value: 0 }

export function color(hex: string): THREE.Color {
  return new THREE.Color(hex)
}

/** Fog for hand-written shaders, matching scene.fog. Needs `vWorld` and the fog uniforms. */
export const FOG_GLSL = /* glsl */ `
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  vec3 fogged(vec3 col, vec3 world) {
    float d = distance(world, cameraPosition);
    return mix(col, uFogColor, smoothstep(uFogNear, uFogFar, d));
  }
`

export function fogUniforms(): Record<string, THREE.IUniform> {
  return {
    uFogColor: { value: color(FOG.color) },
    uFogNear: { value: FOG.near },
    uFogFar: { value: FOG.far },
  }
}
