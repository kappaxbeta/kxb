import * as THREE from 'three'
import { CYAN, now, PINK, time } from './palette'

/** What is under all of it: dark water with a grid on it, and the sun lying in it behind the room. */
export class Sea {
  private material = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uSea: now.sea, uDeep: now.deep, uHaze: now.haze, uSun: now.sun, uLow: now.low, uOne: { value: new THREE.Color(CYAN) }, uTwo: { value: new THREE.Color(PINK) } },
    vertexShader: 'varying vec2 vAt; varying float vFar; void main() { vAt = position.xz; vec4 seen = modelViewMatrix * vec4(position, 1.0); vFar = -seen.z; gl_Position = projectionMatrix * seen; }',
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSea, uDeep, uHaze, uSun, uLow, uOne, uTwo;
      varying vec2 vAt;
      varying float vFar;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
      void main() {
        vec2 p = vAt * 0.6;
        float wave = soft(p * vec2(1.3, 3.4) + vec2(uTime * 0.22, uTime * 0.1)) * 0.6 + soft(p * vec2(3.1, 7.0) - uTime * 0.17) * 0.4;
        vec3 col = mix(uDeep, uSea, wave) + uSun * smoothstep(0.74, 0.86, wave) * 0.12;
        vec2 line = abs(fract(vAt * 0.4) - 0.5), w = fwidth(vAt * 0.4);
        float grid = max(1.0 - smoothstep(w.x * 0.8, w.x * 2.0, 0.5 - line.x), 1.0 - smoothstep(w.y * 0.8, w.y * 2.0, 0.5 - line.y));
        col += mix(uTwo, uOne, step(vAt.x, 0.0)) * grid * 0.2;
        vec2 q = vec2(vAt.x, -vAt.y - 6.4) / 4.6;
        q.x += (soft(vec2(q.y * 9.0, uTime * 0.8)) - 0.5) * 0.07;
        float r = length(q);
        float cut = mix(1.0, step(clamp(0.16 - q.y * 0.5, 0.05, 0.7), fract(q.y * 4.6 + uTime * 0.09)), step(q.y, 0.35));
        col = mix(col, mix(uLow, uSun, smoothstep(-0.8, 0.9, q.y)), smoothstep(1.01, 0.99, r) * cut * 0.9);
        col += uLow * exp(-max(0.0, r - 1.0) * 1.8) * 0.26 * step(1.0, r);
        gl_FragColor = vec4(mix(col, uHaze, smoothstep(26.0, 140.0, vFar)), 1.0);
      }
    `,
  })
  readonly mesh = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), this.material)

  constructor() {
    this.mesh.position.y = -2.4
    this.mesh.frustumCulled = false
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}
