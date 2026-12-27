import * as THREE from 'three'
import { BEND, shared } from './world-shader'

/** A soft dark spot under everything that stands, which is all the shadow a sun on the horizon needs. */
export const SPOT = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
export const shadowMaterial = (): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      ${BEND}
      varying vec2 vAt;
      void main() {
        vAt = position.xz;
        gl_Position = projectionMatrix * viewMatrix * bent(modelMatrix * instanceMatrix * vec4(position, 1.0));
      }
    `,
    fragmentShader: 'varying vec2 vAt; void main() { float r = length(vAt); gl_FragColor = vec4(0.16, 0.06, 0.42, 0.42 * (1.0 - smoothstep(0.35, 1.0, r))); }',
  })
