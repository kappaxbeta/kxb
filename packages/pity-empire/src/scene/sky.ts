import * as THREE from 'three'
import { time } from './neon'
import type { Mood } from './palette'

/** The backdrop: stars, haze and a sun with slats in it, infinitely far off. Space has the stars and no horizon. */
export class Sky {
  private material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: time, uTop: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSpace: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uSpace;
      uniform vec3 uTop, uHaze, uSun, uLow;
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float soft(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y);
        float b = mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y);
        return mix(a, b, f.z);
      }
      void main() {
        vec3 dir = normalize(vDir);
        vec3 cell = floor(dir * 120.0);
        float star = step(0.9962, hash(cell)) * smoothstep(0.34, 0.0, length(fract(dir * 120.0) - 0.5));
        star *= 0.6 + 0.4 * sin(uTime * 1.7 + hash(cell + 3.0) * 40.0);
        // On a planet: haze below, night above, and the sun going down behind the city.
        vec3 land = mix(uHaze, uTop, smoothstep(0.0, 0.42, dir.y));
        vec2 p = vec2(dir.x, dir.y - 0.17) / 0.24;
        if (dir.z < 0.0) {
          float r = length(p);
          float slat = fract(p.y * 7.0 - uTime * 0.06);
          float cut = mix(1.0, smoothstep(0.0, 0.05, slat - clamp(0.14 - p.y * 0.55, 0.0, 0.75)), step(p.y, 0.28));
          land = mix(land, mix(uLow, uSun, smoothstep(-0.75, 0.8, p.y)) * 0.92, smoothstep(1.0, 0.985, r) * cut);
          land += uLow * exp(-max(0.0, r - 1.0) * 2.6) * 0.2 * step(1.0, r);
        }
        land += star * smoothstep(0.15, 0.5, dir.y) * 1.4;
        // Between them: nebulas.
        float cloud = soft(dir * 3.0) * 0.6 + soft(dir * 7.0 + 5.0) * 0.4;
        vec3 space = uTop * 0.7 + mix(uHaze, uLow * 0.45, soft(dir * 2.0 + 9.0)) * smoothstep(0.45, 0.85, cloud) * 0.55 + star * 1.5;
        gl_FragColor = vec4(mix(land, space, uSpace), 1.0);
      }
    `,
  })
  readonly mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), this.material)

  constructor() {
    this.mesh.renderOrder = -10
    this.mesh.frustumCulled = false
  }

  wear(mood: Mood, space: boolean): void {
    const { uniforms } = this.material
    uniforms.uTop.value.set(mood.top)
    uniforms.uHaze.value.set(mood.haze)
    uniforms.uSun.value.set(mood.sun)
    uniforms.uLow.value.set(mood.low)
    uniforms.uSpace.value = space ? 1 : 0
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}
