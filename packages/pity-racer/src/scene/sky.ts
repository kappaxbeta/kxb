import * as THREE from 'three'
import { MOOD_GLSL, moodUniforms } from './palette'
import { scrap, type MakePiece } from './stage'

/** The sky: a gradient, some stars, and a sun with slats in it. Follows the camera, so it is always infinitely far off. */
export const makeSky: MakePiece = ({ mood }) => {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: moodUniforms(mood),
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${MOOD_GLSL}
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() {
        vec3 dir = normalize(vDir);
        vec3 col = skyAt(dir);

        // Stars, on a lattice, only where it is dark enough for them.
        vec3 cell = floor(dir * 130.0);
        vec3 in_ = fract(dir * 130.0) - 0.5;
        float star = step(0.9965, hash(cell)) * smoothstep(0.32, 0.0, length(in_));
        col += star * smoothstep(0.12, 0.5, dir.y) * (0.6 + 0.6 * sin(uTime * 2.0 + hash(cell + 3.0) * 40.0)) * 1.6;

        // The sun: flat, round, and cut into slats that get wider toward the bottom.
        vec2 p = vec2(dir.x, dir.y - SUN.y) / 0.23;
        if (dir.z < 0.0) {
          float r = length(p);
          float disc = smoothstep(1.0, 0.985, r);
          float slat = fract(p.y * 7.0 - uTime * 0.07);
          float cut = mix(1.0, smoothstep(0.0, 0.04, slat - clamp(0.12 - p.y * 0.55, 0.0, 0.75)), step(p.y, 0.28));
          vec3 sun = mix(uSunLow, uSunTop, smoothstep(-0.75, 0.8, p.y)) * 0.95;
          col = mix(col, sun, disc * cut);
          col += uSunLow * exp(-max(0.0, r - 1.0) * 2.6) * 0.22 * (1.0 - disc);
        }
        // Thin high cloud, drawn as lines, because everything here is.
        float band = smoothstep(0.985, 1.0, sin(dir.y * 95.0 + sin(dir.x * 5.0 + uTime * 0.05) * 1.8));
        col += uHaze * band * smoothstep(0.42, 0.16, dir.y) * smoothstep(0.02, 0.1, dir.y) * 0.22;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  const object = new THREE.Mesh(new THREE.SphereGeometry(1900, 40, 24), material)
  object.renderOrder = -10
  object.frustumCulled = false
  return {
    object,
    update: (_stage, _race, _dt, camera) => void object.position.copy(camera.position),
    dispose: () => scrap(object),
  }
}
