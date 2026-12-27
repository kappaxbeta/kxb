import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { time } from './neon'

/** The glass in front: a little bloom, and a television old enough to have scanlines. Quiet, because there are names to read. */
const TELEVISION = {
  uniforms: { tDiffuse: { value: null }, uTime: time, uTear: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uTear;
    varying vec2 vUv;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      float band = floor(uv.y * 22.0 + uTime * 9.0);
      uv.x += (hash(band + floor(uTime * 14.0)) - 0.5) * step(0.7, hash(band * 1.7)) * uTear * 0.05;
      vec2 mid = uv - 0.5;
      float r = length(mid);
      vec2 off = mid * r * (0.003 + uTear * 0.03);
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
      col *= 1.0 - smoothstep(0.45, 0.95, r) * 0.4;
      col *= 0.98 + 0.02 * sin(vUv.y * 900.0);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

export class Lens {
  private composer: EffectComposer
  private television = new ShaderPass(TELEVISION)
  private tear = 0

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
    this.composer.addPass(new RenderPass(scene, camera))
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.4, 0.82))
    this.composer.addPass(this.television)
    this.composer.addPass(new OutputPass())
  }

  size(width: number, height: number, ratio: number): void {
    this.composer.setPixelRatio(ratio)
    this.composer.setSize(width, height)
  }

  rip(by: number): void {
    this.tear = Math.min(1, this.tear + by)
  }

  render(dt: number): void {
    this.tear *= Math.exp(-dt * 5)
    // ShaderPass clones its uniforms, the shared clock included.
    this.television.uniforms.uTime.value = time.value
    this.television.uniforms.uTear.value = this.tear
    this.composer.render(dt)
  }

  dispose(): void {
    for (const pass of this.composer.passes) pass.dispose()
    this.composer.dispose()
  }
}
