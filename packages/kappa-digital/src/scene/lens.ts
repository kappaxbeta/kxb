import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

/** The glass in front: soft light, and a tape that has been played a lot. It tears when somebody goes through a door. */
const TAPE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uTear: { value: 0 }, uWeed: { value: 0 }, uTrip: { value: 0 }, uWide: { value: 1 }, uDuel: { value: 0 }, uBoom: { value: new THREE.Color(0, 0, 0) } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uTear, uWeed, uTrip, uWide, uDuel;
    uniform vec3 uBoom;
    varying vec2 vUv;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      // A trip: the picture sways like something seen through a pool. Slow waves only; nothing in here flickers.
      vec2 sway = vec2(sin(uv.y * 8.0 + uTime * 0.9) + 0.5 * sin(uv.y * 17.0 - uTime * 0.7), cos(uv.x * 7.0 + uTime * 0.8) + 0.5 * cos(uv.x * 15.0 + uTime * 0.6));
      uv = 0.5 + (uv - 0.5) * (1.0 - uTrip * 0.045) + sway * uTrip * 0.011;
      float band = floor(uv.y * 26.0 + uTime * 7.0);
      uv.x += (hash(band + floor(uTime * 16.0)) - 0.5) * step(0.45, hash(band * 1.7)) * uTear * 0.22;
      float block = mix(2000.0, 46.0, smoothstep(0.25, 1.0, uTear));
      uv = mix(uv, (floor(uv * block) + 0.5) / block, step(0.25, uTear));
      vec2 mid = uv - 0.5;
      vec2 off = mid * (dot(mid, mid) * (0.012 + uTear * 0.1) + uTrip * (0.02 + 0.012 * sin(uTime * 0.7)));
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
      if (uTrip > 0.001) {
        // Two fainter pictures, one drawn larger and one smaller, turning slowly against each other.
        float a = 0.06 * sin(uTime * 0.31);
        mat2 spin = mat2(cos(a), -sin(a), sin(a), cos(a));
        vec3 echo = max(texture2D(tDiffuse, 0.5 + spin * mid * 0.9).rgb, texture2D(tDiffuse, 0.5 + mid * spin * 0.8).rgb);
        col = mix(col, max(col, echo * 0.85), uTrip * 0.55);
        // Every colour walks round the wheel, and rings of it walk outwards.
        float angle = uTrip * (0.9 * sin(uTime * 0.35) + 1.5 * sin(length(mid * vec2(uWide, 1.0)) * 9.0 - uTime * 0.9));
        vec3 k = vec3(0.57735);
        col = max(vec3(0.0), col * cos(angle) + cross(k, col) * sin(angle) + k * dot(k, col) * (1.0 - cos(angle)));
        col = mix(vec3(dot(col, vec3(0.3, 0.6, 0.1))), col, 1.0 + uTrip * 0.4);
      }
      col *= 1.0 - smoothstep(0.5, 1.0, length(mid)) * 0.35;
      if (uDuel > 0.001) {
        // Two people have business with each other, and the rest of the world dims for it: blue on one side, pink on the other.
        float side = smoothstep(0.24, 0.6, abs(mid.x)) * 0.62 + smoothstep(0.25, 0.55, abs(mid.y)) * 0.25;
        col *= 1.0 - uDuel * 0.16;
        col = mix(col, mix(vec3(0.02, 0.32, 0.62), vec3(0.62, 0.04, 0.36), smoothstep(-0.3, 0.3, mid.x)), side * uDuel * 0.8);
      }
      // A firework colours the air: most at the edges, where it hides nothing.
      // The rest of the world steps back a little for it.
      col *= 1.0 - 0.3 * max(uBoom.r, max(uBoom.g, uBoom.b));
      col = mix(col, max(col, uBoom), 0.12 + 0.4 * smoothstep(0.15, 0.75, length(mid)));
      if (uWeed > 0.001) {
        // A green edge all the way round, drifting like smoke does.
        vec2 rim = min(vUv, 1.0 - vUv) * vec2(uWide, 1.0) / min(uWide, 1.0);
        float edge = min(rim.x, rim.y) + 0.022 * sin(vUv.x * 11.0 + uTime * 0.8) + 0.022 * sin(vUv.y * 13.0 - uTime * 0.6);
        float aura = 1.0 - smoothstep(0.0, 0.19 + 0.02 * sin(uTime * 0.9), edge);
        col = mix(col, col * vec3(0.72, 1.06, 0.78), uWeed * 0.6);
        col = mix(col, vec3(0.06, 0.9, 0.24), aura * aura * uWeed * 0.85);
        col += vec3(0.25, 1.0, 0.4) * (smoothstep(0.03, 0.0, abs(edge - 0.045)) * 0.5) * uWeed;
      }
      col *= 0.985 + 0.015 * sin(vUv.y * 800.0);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

export class Lens {
  private composer: EffectComposer
  private tape = new ShaderPass(TAPE)
  private tear = 0
  /** For whoever has asked their machine for less movement: the colours, and hardly any of the swaying. */
  readonly gentle = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
    this.composer.addPass(new RenderPass(scene, camera))
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.09, 0.35, 1))
    this.composer.addPass(this.tape)
    this.composer.addPass(new OutputPass())
  }
  size(width: number, height: number, ratio: number): void {
    this.composer.setPixelRatio(ratio)
    this.composer.setSize(width, height)
  }
  rip(): void {
    this.tear = 1
  }
  render(dt: number, time: number, haze: { weed: number; lsd: number }, duel: number, boom: THREE.Color, wide: number): void {
    this.tear = Math.max(0, this.tear - dt * 2.4)
    this.tape.uniforms.uTime.value = time
    this.tape.uniforms.uTear.value = this.tear
    this.tape.uniforms.uWeed.value = haze.weed
    this.tape.uniforms.uTrip.value = haze.lsd * this.gentle
    this.tape.uniforms.uDuel.value = duel
    this.tape.uniforms.uWide.value = wide
    this.tape.uniforms.uBoom.value.copy(boom).multiplyScalar(this.gentle)
    this.composer.render(dt)
  }
  dispose(): void {
    for (const pass of this.composer.passes) pass.dispose()
    this.composer.dispose()
  }
}
