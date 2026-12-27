import * as THREE from 'three'

/**
 * The colours, and the shader bits every hologram shares.
 *
 * Hyperwave is vaporwave after dark: the sunset is gone, what is left is a
 * near-black indigo with the neon turned up - hot pink, cyan, violet - and gold
 * for the one thing worth having. Each tower wears one of three colourways of
 * that list (`TINTS`), so the round changes mood as you climb.
 *
 * Glow is brightness, as in the other pity games: anything past about 0.7 is
 * picked up by the bloom pass (./bloom), so "how much does it glow" is "how
 * far past 1 is its colour". Keep fills dark and edges hot.
 */

export const HOLO = {
  void: '#04010f',
  deep: '#0b0324',
  indigo: '#1b0a4a',
  pink: '#ff2bd6',
  cyan: '#2ef2ff',
  violet: '#8a4dff',
  mint: '#5bffc8',
  gold: '#ffd84a',
  orange: '#ff8a3d',
  ice: '#dcfdff',
}

export type Tint = {
  /** The girders' edges. */
  beam: string
  /** The truss lines through their faces. */
  truss: string
  /** Ladders. */
  ladder: string
  /** Rings. */
  ring: string
  /** The grid on the floor of the void. */
  grid: string
}

export const TINTS: Tint[] = [
  { beam: HOLO.pink, truss: HOLO.violet, ladder: HOLO.cyan, ring: HOLO.orange, grid: HOLO.violet },
  { beam: HOLO.cyan, truss: HOLO.pink, ladder: HOLO.mint, ring: HOLO.pink, grid: HOLO.pink },
  { beam: HOLO.violet, truss: HOLO.cyan, ladder: HOLO.pink, ring: HOLO.mint, grid: HOLO.cyan },
]

/** One clock for every animated shader. */
export const neonTime = { value: 0 }

export function color(hex: string, bright = 1): THREE.Color {
  return new THREE.Color(hex).multiplyScalar(bright)
}

/**
 * The hologram look, for anything that is a projection rather than a thing:
 * lit at the rim (fresnel), striped by scanlines that crawl upward in world
 * space, and flickering very slightly. The runner, the king and the crown's
 * beam all wear it.
 */
export const HOLOGRAM_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

export const HOLOGRAM_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uRim;
  uniform float uOpacity;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float rim = pow(1.0 - facing, 2.2);
    float scan = 0.65 + 0.35 * step(0.5, fract(vWorld.y * 9.0 - uTime * 1.6));
    float flicker = 0.92 + 0.08 * sin(uTime * 37.0 + vWorld.y * 3.0);
    vec3 col = (uColor * (0.55 + 0.45 * facing) + uRim * rim * 2.2) * scan * flicker;
    gl_FragColor = vec4(col, uOpacity * (0.75 + 0.25 * rim));
  }
`

export function hologram(fill: string, rim: string, opacity = 0.92): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: HOLOGRAM_VERTEX,
    fragmentShader: HOLOGRAM_FRAGMENT,
    uniforms: {
      uTime: neonTime,
      uColor: { value: color(fill) },
      uRim: { value: color(rim) },
      uOpacity: { value: opacity },
    },
    transparent: opacity < 1,
    depthWrite: true,
  })
}
