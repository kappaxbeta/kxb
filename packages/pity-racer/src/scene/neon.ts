import * as THREE from 'three'
import type { Mood } from '../track'
import { MOOD_GLSL, moodUniforms } from './palette'

/**
 * Neon you can hang on anything: a dark body, a bright rim, and a colour that
 * climbs from one to another. `solid` 1 is a tube that only glows; 0 is an
 * object that only shows its edges.
 */
export function neon(mood: Mood, low: string, high: string, options: { tall?: number; solid?: number; far?: number } = {}): THREE.ShaderMaterial {
  const { tall = 10, solid = 1, far = 1100 } = options
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      ...moodUniforms(mood),
      uLow: { value: new THREE.Color(low) },
      uHigh: { value: new THREE.Color(high) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vTall;
      void main() {
        mat4 model = modelMatrix;
        #ifdef USE_INSTANCING
          model = modelMatrix * instanceMatrix;
        #endif
        vec4 world = model * vec4(position, 1.0);
        vWorld = world.xyz;
        vTall = position.y / ${tall.toFixed(2)};
        vNormal = normalize(mat3(model) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${MOOD_GLSL}
      uniform vec3 uLow, uHigh;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vTall;
      void main() {
        vec3 toEye = cameraPosition - vWorld;
        vec3 eye = normalize(toEye);
        float face = min(1.0, abs(dot(normalize(vNormal), eye)));
        vec3 tone = mix(uLow, uHigh, clamp(vTall, 0.0, 1.0));
        float rim = pow(1.0 - face, 2.2);
        vec3 dark = uZenith * 0.5 + tone * (0.05 + rim * 1.1);
        vec3 lit = tone * 1.1 + pow(face, 3.0) * 0.18;
        gl_FragColor = vec4(fadeOut(mix(dark, lit, ${solid.toFixed(2)}), toEye, 260.0, ${far.toFixed(1)}), 1.0);
      }
    `,
  })
}
