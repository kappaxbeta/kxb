import * as THREE from 'three'
import { dawn, now, time } from './palette'

/** The backdrop, seen on the cover and by whoever looks up: bands of cloud, stars that go out, and a sun that comes up in slats. */
export class Sky {
  private material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: time, uDawn: dawn, uTop: now.top, uHaze: now.haze, uSun: now.sun, uLow: now.low },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uDawn;
      uniform vec3 uTop, uHaze, uSun, uLow;
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() {
        vec3 dir = normalize(vDir);
        vec3 col = mix(uHaze, uTop, smoothstep(0.0, 0.5, dir.y));
        // Clouds in long flat strips, the way a printer would do them.
        float strip = floor(dir.y * 46.0);
        float reach = sin(strip * 12.7) * 0.5 + 0.5;
        float cloud = step(0.62, fract(dir.x * (0.7 + reach) + strip * 0.37 + uTime * 0.004 * (reach - 0.3))) * step(0.03, dir.y) * smoothstep(0.42, 0.06, dir.y);
        col = mix(col, mix(uLow, uSun, 0.35), cloud * 0.2);
        vec3 cell = floor(dir * 110.0);
        float star = step(0.9955, hash(cell)) * smoothstep(0.34, 0.0, length(fract(dir * 110.0) - 0.5));
        col += star * smoothstep(0.1, 0.4, dir.y) * (0.6 + 0.4 * sin(uTime * 1.7 + hash(cell + 3.0) * 40.0)) * 1.3 * (1.0 - uDawn);
        if (dir.z < 0.0) {
          vec2 p = vec2(dir.x, dir.y - mix(0.03, 0.2, uDawn)) / 0.23;
          float r = length(p);
          float slat = fract(p.y * 6.0 - uTime * 0.05);
          float cut = mix(1.0, smoothstep(0.0, 0.05, slat - clamp(0.12 - p.y * 0.5, 0.0, 0.72)), step(p.y, 0.3));
          col = mix(col, mix(uLow, uSun, smoothstep(-0.8, 0.8, p.y)), smoothstep(1.0, 0.985, r) * cut);
          col += uLow * exp(-max(0.0, r - 1.0) * 2.4) * 0.22 * step(1.0, r);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  readonly mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), this.material)

  constructor() {
    this.mesh.renderOrder = -10
    this.mesh.frustumCulled = false
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}
