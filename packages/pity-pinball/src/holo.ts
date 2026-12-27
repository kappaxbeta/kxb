import * as THREE from 'three'
import { HUE_GLSL, holoTime } from './palette'

/**
 * The hologram: what every wall, rail and cap on the table is made of.
 *
 * Pity bowling's argument, kept: a hologram is colour in its *edges* (a
 * Fresnel rim, bright where the surface turns away and nearly clear
 * face-on), the colour runs through the rainbow with the viewing angle so it
 * reads as diffraction rather than paint, and scanlines crawl up it, because
 * without them it is just glass. Additive and depth-write-off, so overlapping
 * shells brighten each other instead of fighting over who is in front.
 *
 * `flash` is a uniform a caller can push to 1 on a hit and let decay - the
 * same material then lights up white-hot for a moment, which is a bumper.
 */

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
uniform float uSpread;
uniform float uOpacity;
uniform float uFlash;
varying vec3 vNormalW;
varying vec3 vPosW;
${HUE_GLSL}
void main() {
  vec3 view = normalize(cameraPosition - vPosW);
  float facing = abs(dot(normalize(vNormalW), view));
  float rim = pow(1.0 - facing, 2.0);
  float scan = 0.55 + 0.45 * sin(vPosW.y * 70.0 - vPosW.z * 6.0 - uTime * 6.0);
  float sweep = pow(0.5 + 0.5 * sin(-vPosW.z * 0.9 + uTime * 2.2), 24.0);
  vec3 colour = hue(fract(uHue + rim * uSpread + vPosW.x * 0.03 - vPosW.z * 0.02 + uTime * 0.05));
  float alpha = (0.08 + rim * 0.92) * scan * uOpacity + sweep * 0.25 * uOpacity;
  vec3 lit = mix(colour * (0.6 + rim * 1.4 + sweep * 1.5), vec3(2.6), uFlash * 0.75);
  gl_FragColor = vec4(lit, clamp(alpha + uFlash * 0.6, 0.0, 1.0));
}
`

export type HoloMaterial = THREE.ShaderMaterial & {
  uniforms: { uFlash: { value: number }; uHue: { value: number } }
}

export function holoMaterial({
  hue = 0.8,
  spread = 0.5,
  opacity = 1,
  side = THREE.FrontSide,
}: { hue?: number; spread?: number; opacity?: number; side?: THREE.Side } = {}): HoloMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uTime: holoTime,
      uHue: { value: hue },
      uSpread: { value: spread },
      uOpacity: { value: opacity },
      uFlash: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side,
  }) as HoloMaterial
}

/**
 * Lines of light: edges whose colour runs along them over time, bright enough
 * to bloom. World-space so neighbouring edges are never all the same hue.
 */
export function lightLineMaterial(hue = 0, opacity = 1, brightness = 1.6): THREE.ShaderMaterial {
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
      uniform float uBright;
      varying vec3 vPosW;
      ${HUE_GLSL}
      void main() {
        float h = fract(uHue + (vPosW.x - vPosW.z) * 0.035 + uTime * 0.09);
        float flicker = 0.88 + 0.12 * sin(uTime * 29.0 + vPosW.z * 13.0);
        gl_FragColor = vec4(hue(h) * uBright, uOpacity * flicker);
      }
    `,
    uniforms: { uTime: holoTime, uHue: { value: hue }, uOpacity: { value: opacity }, uBright: { value: brightness } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}
