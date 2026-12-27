import * as THREE from 'three'

/**
 * The beam, without the component: drawn by React on the web (`flares.tsx`)
 * and by a plain script on the phone's world page (`world/_phone/flares.ts`).
 */

/** Seconds a beam lives for. */
export const BEAM_LIFE = 0.85

/** Cells. The beam's reach and thickness. */
export const BEAM_LENGTH = 42
export const BEAM_WIDTH = 1.35

/** Chest height, so a beam leaves the body rather than the floor. */
export const CHEST = 1.15

const VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FRAGMENT = `
precision highp float;

uniform float uFade;
uniform float uShift;
uniform float uSpread;
/** 0 draws the wheel across the shape, 1 along it. */
uniform float uAlong;

varying vec2 vUv;

vec3 wheel(float hue) {
  /* The usual compact HSV-to-RGB. Saturation and value are fixed: this is
     light, and light that is not bright is not light. */
  vec3 k = fract(hue + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0));
  return clamp(abs(k * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}

void main() {
  float band = mix(vUv.y, vUv.x, uAlong);
  float across = mix(vUv.x, vUv.y, uAlong);

  /* Soft at both edges, so the shape has no cut line anywhere - a hard edge is
     the one thing that would make this read as a painted plane. */
  float edge = smoothstep(0.0, 0.22, across) * smoothstep(1.0, 0.78, across);

  /* And soft at the far end, so a beam ends in air rather than in a wall. */
  float reach = mix(1.0, smoothstep(1.0, 0.35, band), uAlong);

  vec3 rgb = wheel(fract(band * uSpread + uShift));
  /* Whitened down the middle: every real beam has a core hotter than its
     colour, and it is what stops a rainbow reading as a sticker. */
  rgb = mix(rgb, vec3(1.0), pow(edge, 6.0) * 0.65);

  float bright = edge * reach * uFade;
  gl_FragColor = vec4(rgb * bright, bright);
}
`

/**
 * One material per flare, disposed with it.
 *
 * Sharing one would be cheaper and wrong: every uniform here is per-flare -
 * how far through its life it is, how far the colours have crept round the
 * wheel - and two beams cast half a second apart must not fade together.
 */
export function rainbowMaterial(along: number, spread: number) {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uFade: { value: 0 },
      uShift: { value: Math.random() },
      uSpread: { value: spread },
      uAlong: { value: along },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}

/**
 * The two uniform writes, out here rather than inline.
 *
 * Not a style choice, and the same one `_canvas/rainbow.tsx` makes for the same
 * reason: a uniform is mutable state on a long-lived object, and this repo's
 * lint refuses a memo value modified anywhere the compiler thinks is render -
 * which includes the body of the hook that made it. A plain function taking the
 * material as an argument is neither, and it is honest about what it is:
 * imperative renderer state, written from a frame callback.
 */
export function wind(material: THREE.ShaderMaterial, fade: number, creep: number) {
  material.uniforms.uFade.value = fade
  material.uniforms.uShift.value += creep
}
