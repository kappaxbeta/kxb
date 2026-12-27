import * as THREE from 'three'
import { Kit } from './kit'
import { INK } from './palette'
import { time } from './palette'

/** A ghost: you, minus the legs, in one colour and see-through. Resting ones are only just there. */
export function spectreModel(): THREE.BufferGeometry {
  const plain = { colour: '#ffffff' }
  const eye = { colour: INK, glow: 1 }
  const kit = new Kit().at(0, 0, 0)
  kit.drum(0, 0.02, 0, 0.05, 0.2, 0.3, 9, plain).drum(0, 0.32, 0, 0.2, 0.21, 0.2, 9, plain).drum(0, 0.52, 0, 0.21, 0.13, 0.17, 9, plain)
  // The cap came along.
  kit.drum(0, 0.66, 0, 0.17, 0.11, 0.1, 9, plain).box(0, 0.67, -0.17, 0.2, 0.03, 0.12, plain)
  for (const side of [-1, 1]) {
    kit.at(side * 0.22, 0.36, 0.05, 0, -0.5, side * 0.5).drum(0, 0, 0, 0.05, 0.03, 0.18, 6, plain)
    kit.at(0, 0, 0).box(side * 0.075, 0.5, 0.19, 0.055, 0.09, 0.03, eye)
  }
  kit.box(0, 0.41, 0.2, 0.06, 0.04, 0.03, eye)
  return kit.build()
}

/** `iState.y` is how ready it is, `iState.w` a number of its own. */
export function spectreMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: { uTime: time },
    vertexShader: /* glsl */ `
      attribute vec4 aTrait;
      attribute vec3 iTint;
      attribute vec4 iState;
      uniform float uTime;
      varying vec3 vTint, vFacing, vSeen;
      varying float vEye, vReady, vHigh;
      void main() {
        vTint = iTint;
        vEye = aTrait.y;
        vReady = iState.y;
        vHigh = position.y;
        vec3 at = position;
        // The hem swings, and more the lower it is.
        at.x += sin(uTime * 4.0 + iState.w * 9.0 + at.y * 7.0) * 0.05 * smoothstep(0.4, 0.0, at.y);
        vFacing = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
        vec4 seen = modelViewMatrix * instanceMatrix * vec4(at, 1.0);
        vSeen = normalize(-seen.xyz);
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vTint, vFacing, vSeen;
      varying float vEye, vReady, vHigh;
      void main() {
        float rim = pow(1.0 - abs(dot(vFacing, vSeen)), 1.6);
        float lines = 0.92 + 0.08 * sin(vHigh * 70.0 - uTime * 5.0);
        vec3 col = mix(vTint * vTint * 0.95, vec3(1.0), rim * 0.4) * lines * mix(0.7, 1.15, vReady);
        float alpha = mix(0.36, 0.66, vReady) + rim * 0.34;
        alpha *= smoothstep(0.0, 0.22, vHigh);
        col = mix(col, vec3(0.1, 0.04, 0.26), vEye);
        gl_FragColor = vec4(col, mix(alpha, mix(0.6, 0.95, vReady), vEye));
        #include <colorspace_fragment>
      }
    `,
  })
}
