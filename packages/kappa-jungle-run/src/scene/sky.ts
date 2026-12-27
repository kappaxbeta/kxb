import * as THREE from 'three'
import type { Piece, View } from './view'

/** The sky, three rows of far-off treetops, the sun, and at night the stars. */
export class Sky implements Piece {
  readonly object: THREE.Mesh
  private material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: { uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 }, uTurn: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith, uHorizon, uFog, uSun;
      uniform float uNight, uTime, uTurn;
      varying vec3 vDir;
      float hash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
      float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float bumps(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
      void main() {
        vec3 dir = normalize(vDir);
        float up = dir.y;
        vec3 col = mix(uHorizon, uZenith, smoothstep(0.02, 0.62, up));
        vec3 sun = normalize(vec3(-0.34, 0.3, -1.0));
        float near = max(0.0, dot(dir, sun));
        col += uSun * (pow(near, 900.0) * 3.0 + pow(near, 60.0) * 0.35 + pow(near, 7.0) * 0.22);
        vec3 cell = floor(dir * 120.0);
        float star = step(0.9955, hash3(cell)) * smoothstep(0.4, 0.0, length(fract(dir * 120.0) - 0.5));
        col += star * uNight * (0.7 + 0.5 * sin(uTime * 2.0 + hash3(cell + 2.0) * 40.0)) * 1.6;
        float turn = atan(dir.x, -dir.z) + uTurn;
        for (int n = 0; n < 3; n++) {
          float k = float(n);
          float wide = 9.0 + k * 7.0;
          float top = 0.17 - k * 0.065 + (bumps(turn * wide + k * 31.0) * 0.6 + bumps(turn * wide * 3.1 + k * 7.0) * 0.28 + bumps(turn * wide * 9.0) * 0.12) * (0.13 - k * 0.025);
          col = mix(col, mix(uHorizon, uFog * (0.86 - k * 0.1), 0.45 + k * 0.25), smoothstep(top + 0.004, top - 0.004, up));
        }
        gl_FragColor = vec4(mix(col, uFog, smoothstep(0.03, -0.1, up)), 1.0);
        #include <colorspace_fragment>
      }`,
  })

  constructor() {
    this.object = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), this.material)
    this.object.frustumCulled = false
    this.object.renderOrder = -10
  }
  update({ day, time, s }: View): void {
    const { uniforms } = this.material
    uniforms.uZenith.value.copy(day.now.zenith)
    uniforms.uHorizon.value.copy(day.now.horizon)
    uniforms.uFog.value.copy(day.now.fog)
    uniforms.uSun.value.copy(day.now.sun)
    uniforms.uNight.value = Math.max(0, day.now.glow - 0.5)
    uniforms.uTime.value = time
    uniforms.uTurn.value = s * 0.0004
  }
  dispose(): void {
    this.object.geometry.dispose()
    this.material.dispose()
  }
}
