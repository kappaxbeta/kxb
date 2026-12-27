import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { dawn, time } from './palette'

/**
 * The glass in front: a little bloom, and a tape that is not in the best of
 * health. `tear` is a glitch; `wind` is a rewind, and turns the whole picture
 * into the noise bars everybody over thirty can hear.
 */
const TAPE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uTear: { value: 0 }, uWind: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uTear, uWind;
    varying vec2 vUv;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      float band = floor(uv.y * 22.0 + uTime * 9.0);
      uv.x += (hash(band + floor(uTime * 14.0)) - 0.5) * step(0.7, hash(band * 1.7)) * uTear * 0.06;
      // Three bars of noise climbing the picture, and everything between them leaning.
      float bar = smoothstep(0.12, 0.0, abs(fract(uv.y * 3.0 + uTime * 1.9) - 0.5));
      uv.x += (sin(uv.y * 26.0 + uTime * 40.0) * 0.004 + (hash(floor(uv.y * 240.0) + floor(uTime * 30.0)) - 0.5) * 0.05 * bar) * uWind;
      vec2 mid = uv - 0.5;
      float r = length(mid);
      vec2 off = mid * r * (0.0025 + uTear * 0.03) + vec2(0.006 * uWind, 0.0);
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
      col = mix(col, vec3(dot(col, vec3(0.3, 0.55, 0.15))) * vec3(0.8, 0.85, 1.25), uWind * 0.55);
      col += bar * uWind * hash(floor(uv.x * 160.0) + floor(uv.y * 240.0) * 7.0 + floor(uTime * 30.0)) * 0.45;
      col *= 1.0 - smoothstep(0.5, 1.0, r) * 0.3;
      col *= 0.985 + 0.015 * sin(vUv.y * 900.0);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

export class Lens {
  private composer: EffectComposer
  private bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.45, 0.8)
  private tape = new ShaderPass(TAPE)
  private tear = 0
  private wind = 0

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
    this.composer.addPass(new RenderPass(scene, camera))
    this.composer.addPass(this.bloom)
    this.composer.addPass(this.tape)
    this.composer.addPass(new OutputPass())
  }

  size(width: number, height: number, ratio: number): void {
    this.composer.setPixelRatio(ratio)
    this.composer.setSize(width, height)
  }
  rip(by: number): void {
    this.tear = Math.min(1, this.tear + by)
  }
  rewind(): void {
    this.wind = 1.25
  }

  render(dt: number): void {
    this.tear *= Math.exp(-dt * 5)
    this.wind = Math.max(0, this.wind - dt * 1.3)
    // By morning everything is pale, and a bloom that was right at midnight would wash it out.
    this.bloom.strength = 0.34 - 0.22 * dawn.value
    this.bloom.threshold = 0.78 + 0.16 * dawn.value
    this.tape.uniforms.uTime.value = time.value % 600
    this.tape.uniforms.uTear.value = this.tear
    this.tape.uniforms.uWind.value = Math.min(1, this.wind)
    this.composer.render(dt)
  }

  dispose(): void {
    for (const pass of this.composer.passes) pass.dispose()
    this.composer.dispose()
  }
}
