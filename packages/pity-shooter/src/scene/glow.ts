import * as THREE from 'three'
import { color, time } from './palette'

/**
 * The look of anything that is a *thing* - a body, a gun, a pickup.
 *
 * Dark in the middle, bright at the rim, a little light from above, and thin
 * bands crawling up it so it never quite stands still. `flash` whites it out
 * for a moment, which is what being shot looks like. `lines` draws the
 * ground's contours up it, for things that are part of the island.
 */

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vUp;
  void main() {
    vec4 local = vec4(position, 1.0);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      n = mat3(instanceMatrix) * n;
    #endif
    vec4 world = modelMatrix * local;
    vNormal = normalize(mat3(modelMatrix) * n);
    vView = normalize(cameraPosition - world.xyz);
    vUp = world.y;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uFill;
  uniform float uRim;
  uniform float uFlash;
  uniform float uFade;
  uniform float uLines;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vUp;
  void main() {
    vec3 n = normalize(vNormal + vec3(1e-6));
    float facing = clamp(dot(n, normalize(vView)), 0.0, 1.0);
    float rim = pow(1.0 - facing, 2.4);
    float sky = 0.55 + 0.45 * n.y;
    float band = 0.9 + 0.1 * step(0.5, fract(vUp * 7.0 - uTime * 0.9));
    vec3 col = uColor * (uFill * sky + rim * uRim) * band;
    if (uLines > 0.0) {
      // The island's own contour, carried on up whatever is standing on it.
      float edge = max(fwidth(vUp), 1e-5);
      float near = abs(fract(vUp - 0.5) - 0.5);
      col += uColor * uLines * (1.0 - smoothstep(edge * 0.6, edge * 1.8, near)) * (1.0 - smoothstep(0.25, 0.6, edge)) * (1.0 - abs(n.y));
    }
    col = mix(col, vec3(1.6), uFlash * 0.8);
    gl_FragColor = vec4(col, uFade);
  }
`

export function glow(hex: string, { fill = 0.42, rim = 1.5, fade = 1, lines = 0 } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uTime: time,
      uColor: { value: color(hex) },
      uFill: { value: fill },
      uRim: { value: rim },
      uFlash: { value: 0 },
      uFade: { value: fade },
      uLines: { value: lines },
    },
    transparent: fade < 1,
  })
}

/** Pure light: no shading, past white if asked. For visors, muzzles and rings. */
export const light = (hex: string, bright = 1.4, opacity = 1): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({
    color: color(hex, bright),
    toneMapped: false,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
    side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide,
  })
