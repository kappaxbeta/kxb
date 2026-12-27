import * as THREE from 'three'

/**
 * The one look everything that is not the lane or the pins shares: a
 * hologram.
 *
 * A hologram, as people picture one, is three things, and this is those three
 * and nothing more. Its colour lives in its *edges* - a Fresnel rim, bright
 * where the surface turns away from you and nearly clear face-on - so a shape
 * reads as a shell of light rather than a solid. The colour is the rainbow,
 * running across the rim with the viewing angle, which is what makes it look
 * like diffraction rather than paint. And it has scanlines crawling up it,
 * because without them it is just glass.
 *
 * Additive and depth-write-off, so overlapping holograms brighten each other
 * instead of hiding each other - the way light behaves, and the way nobody
 * wants a stack of transparent shells to sort.
 */

/**
 * The clock every hologram reads, shared rather than per-material.
 *
 * One uniform object handed to every material means one write per frame
 * animates all of them - `<HoloClock>` does it. A clock per material would be
 * forty writes and forty chances to drift.
 */
export const holoTime = { value: 0 }

/** Hue to RGB, the cheap branchless way. Shared by every shader in this folder. */
export const HUE_GLSL = /* glsl */ `
vec3 hue(float h) {
  return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
}
`

const VERTEX = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosW = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uHue;
uniform float uOpacity;
uniform float uScan;
varying vec3 vNormalW;
varying vec3 vPosW;
${HUE_GLSL}
void main() {
  vec3 view = normalize(cameraPosition - vPosW);
  float facing = abs(dot(normalize(vNormalW), view));
  float rim = pow(1.0 - facing, 2.2);
  float scan = 1.0 - uScan + uScan * (0.5 + 0.5 * sin(vPosW.y * 90.0 - uTime * 7.0));
  float sweep = pow(0.5 + 0.5 * sin(vPosW.y * 2.5 - uTime * 1.7), 18.0);
  vec3 colour = hue(fract(uHue + rim * 0.55 + vPosW.y * 0.08 + uTime * 0.04));
  float alpha = (0.05 + rim * 0.95) * scan * uOpacity + sweep * 0.12 * uOpacity;
  gl_FragColor = vec4(colour * (0.55 + rim * 1.2 + sweep), alpha);
}
`

export function holoMaterial({
  hue = 0,
  opacity = 1,
  scan = 0.6,
  side = THREE.FrontSide,
}: { hue?: number; opacity?: number; scan?: number; side?: THREE.Side } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uTime: holoTime,
      uHue: { value: hue },
      uOpacity: { value: opacity },
      uScan: { value: scan },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side,
  })
}

/**
 * Lines of light: wireframe edges whose colour runs along them over time.
 * Positions are world-space so neighbouring shapes are not all the same hue.
 */
export function holoLineMaterial(hue = 0, opacity = 0.9): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vPosW;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vPosW = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHue;
      uniform float uOpacity;
      varying vec3 vPosW;
      ${HUE_GLSL}
      void main() {
        float h = fract(uHue + (vPosW.x + vPosW.y - vPosW.z) * 0.07 + uTime * 0.08);
        float flicker = 0.85 + 0.15 * sin(uTime * 23.0 + vPosW.y * 40.0);
        gl_FragColor = vec4(hue(h) * 1.4, uOpacity * flicker);
      }
    `,
    uniforms: { uTime: holoTime, uHue: { value: hue }, uOpacity: { value: opacity } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}
