import * as THREE from 'three'

/**
 * Hyperwave: the colours, the one clock, and the bits of shader every glowing
 * surface on the table shares.
 *
 * A short list, like pity golf's sunset - magenta, cyan, violet, a sun yellow
 * and a near-black ink to put them on - plus chrome for the cabinet's
 * metal, which only reads as anything because it mirrors the room. Glow is
 * brightness, not a material: anything past ~0.7 here is picked up by the bloom pass (./bloom), so "how
 * much does this glow" is "how far past 1 is its colour".
 */

export const HYPER = {
  ink: '#05021a',
  deep: '#0d0533',
  violet: '#7c4dff',
  magenta: '#ff2bd6',
  cyan: '#22e8ff',
  mint: '#5bffcf',
  sun: '#ffe45c',
  orange: '#ff8a3d',
  chrome: '#dfe6ff',
  ice: '#e6fdff',
}

/** One clock for every animated shader: one write per frame moves all of them. */
export const holoTime = { value: 0 }

export function color(hex: string): THREE.Color {
  return new THREE.Color(hex)
}

/** Hue to RGB, branchless. */
export const HUE_GLSL = /* glsl */ `
vec3 hue(float h) {
  return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
}
`

/** The void's fog, in the floor's own violet so the far edge of the world melts away. */
export const FOG = { color: '#120632', near: 40, far: 140 }
