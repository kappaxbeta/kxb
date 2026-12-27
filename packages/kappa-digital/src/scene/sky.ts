import * as THREE from 'three'
import type { Air } from './mood'
import { shared } from './world-shader'

/**
 * The sky, painted straight onto the screen behind everything else. It is told
 * where the horizon is, because on a bent world that is wherever the ground
 * happens to fall away. The more signal the village has, the more is up there.
 */
export class Sky {
  readonly mesh: THREE.Mesh
  private uniforms = {
    ...shared,
    uTop: { value: new THREE.Color() },
    uMiddle: { value: new THREE.Color() },
    uLow: { value: new THREE.Color() },
    uDisc: { value: new THREE.Color() },
    /** Height of the horizon, width over height, how far the player has walked, and bars of signal. */
    uView: { value: new THREE.Vector4(0, 1, 0, 1) },
  }

  constructor() {
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uMiddle, uLow, uDisc;
        uniform vec4 uView;
        uniform float uTime, uNight;
        varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float tri(vec2 p, vec2 at, float size) {
          p -= at;
          return max(abs(p.x) * 0.86 + p.y * 0.5, -p.y) - size;
        }
        void main() {
          vec2 p = vec2(vAt.x * uView.y, vAt.y - uView.x);
          float up = clamp(p.y / 1.1, 0.0, 1.0);
          vec3 col = mix(uLow, uMiddle, smoothstep(0.0, 0.32, up));
          col = mix(col, uTop, smoothstep(0.25, 1.0, up));
          // Stars are pixels, and some of them are loose.
          vec2 cell = floor((p + vec2(uView.z * 0.01, 0.0)) * 58.0);
          float star = step(0.988, hash(cell)) * (0.5 + 0.5 * sin(uTime * (1.0 + hash(cell + 3.0) * 3.0) + hash(cell) * 40.0));
          col += star * (0.15 + 0.85 * uNight) * smoothstep(0.1, 0.5, up);
          float drift = uView.z;
          if (uView.w > 3.5) {
            float wave = p.y - 0.62 - 0.1 * sin(p.x * 2.1 + uTime * 0.21) - 0.05 * sin(p.x * 5.3 - uTime * 0.33);
            float curtain = exp(-abs(wave) * 7.0) * step(0.0, wave + 0.16) * (0.6 + 0.4 * sin(p.x * 34.0 + uTime));
            col += mix(vec3(0.1, 1.0, 0.75), vec3(0.9, 0.3, 1.0), smoothstep(-0.1, 0.25, wave)) * curtain * 0.32;
          }
          // The sun sits on the horizon, cut into slats from below, and never quite sets.
          vec2 s = p - vec2(-0.04 * drift * 0.1, 0.2);
          float r = length(s);
          float slat = step(0.0, sin((s.y - uTime * 0.012) * 95.0) + 0.35 + s.y * 9.0);
          float disc = (1.0 - smoothstep(0.375, 0.382, r)) * (s.y > 0.06 ? 1.0 : slat);
          vec3 fire = mix(uDisc, vec3(1.0, 0.93, 0.55), smoothstep(-0.3, 0.36, s.y));
          col += uDisc * exp(-r * 2.9) * 0.4;
          col = mix(col, fire, disc);
          if (uView.w > 1.5) {
            vec2 q = p - vec2(0.86 - drift * 0.006, 0.66);
            float ball = 1.0 - smoothstep(0.085, 0.089, length(q));
            vec2 tilt = mat2(0.94, -0.34, 0.34, 0.94) * q;
            float hoop = abs(length(tilt * vec2(1.0, 4.2)) - 0.155);
            float ring = (1.0 - smoothstep(0.008, 0.014, hoop)) * (tilt.y < 0.0 || ball < 0.5 ? 1.0 : 0.0);
            col = mix(col, mix(vec3(0.45, 0.95, 1.0), vec3(0.72, 0.42, 1.0), smoothstep(-0.09, 0.09, q.x + q.y)), ball);
            col = mix(col, vec3(1.0, 0.75, 0.95), ring);
          }
          if (uView.w > 2.5) {
            for (int i = 0; i < 4; i++) {
              float n = float(i);
              vec2 at = vec2(-1.15 + n * 0.62 - drift * (0.004 + n * 0.002), 0.5 + 0.17 * sin(n * 2.4) + 0.025 * sin(uTime * 0.5 + n));
              float shape = tri(p, at, 0.035 + 0.012 * mod(n, 2.0));
              col = mix(col, mix(vec3(1.0, 0.5, 0.85), vec3(0.4, 1.0, 0.95), mod(n, 2.0)), 1.0 - smoothstep(0.003, 0.007, abs(shape)));
            }
          }
          if (uView.w > 4.5) {
            for (int i = 0; i < 3; i++) {
              float n = float(i);
              float run = fract(uTime * 0.09 + n * 0.37);
              vec2 at = vec2(-1.6 + run * 3.6 + n * 0.3, 1.05 - run * 0.7 + n * 0.1);
              vec2 q = p - at;
              float along = dot(q, normalize(vec2(-3.6, 0.7)));
              float tail = step(0.0, along) * step(along, 0.3) * (1.0 - along / 0.3) * step(abs(dot(q, normalize(vec2(0.7, 3.6)))), 0.005);
              col += tail * vec3(0.9, 1.0, 1.0);
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -10
  }

  update(air: Air, horizon: number, aspect: number, walked: number, bars: number): void {
    this.uniforms.uTop.value.copy(air.top)
    this.uniforms.uMiddle.value.copy(air.middle)
    this.uniforms.uLow.value.copy(air.low)
    this.uniforms.uDisc.value.copy(air.sun)
    this.uniforms.uView.value.set(horizon, aspect, walked, bars)
  }
}
