'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { myCar } from '../net'
import { TOP } from '../race'
import { time } from './palette'
import type { Stage } from './stage'

/**
 * The glass in front of it all: bloom, because neon is mostly bloom, and then
 * one pass that is an old television being driven too fast. The colours come
 * apart with speed, streaks run in from the edges on a boost, and a storm or a
 * hit tears the picture into bands.
 */
const TELEVISION = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFast: { value: 0 }, uHot: { value: 0 }, uSting: { value: 0 }, uDazed: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uFast, uHot, uSting, uDazed;
    varying vec2 vUv;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      float torn = max(uSting, uDazed * 0.45);
      float band = floor(uv.y * 26.0 + uTime * 9.0);
      uv.x += (hash(band + floor(uTime * 14.0)) - 0.5) * step(0.72, hash(band * 1.7)) * torn * 0.07;
      vec2 mid = uv - 0.5;
      float r = length(mid);
      vec2 off = mid * r * (0.004 + uFast * 0.008 + uHot * 0.016 + torn * 0.05);
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);

      float turn = atan(mid.y, mid.x) * 30.0;
      float lane = floor(turn);
      float seed = hash(lane + 3.0);
      float run = fract(seed * 7.0 - uTime * (2.4 + seed * 2.0));
      float streak = smoothstep(0.36, 0.7, r) * step(0.66, seed) * smoothstep(0.0, 0.3, run) * smoothstep(1.0, 0.5, run) * (1.0 - abs(fract(turn) - 0.5) * 2.0);
      col += mix(vec3(0.5, 0.9, 1.0), vec3(1.0, 0.65, 0.9), seed) * streak * uHot * 0.4;

      col = mix(col, vec3(dot(col, vec3(0.3, 0.6, 0.1))) * vec3(0.7, 0.75, 1.2), uDazed * 0.4);
      col *= 1.0 - smoothstep(0.4, 0.95, r) * 0.45;
      col *= 0.975 + 0.025 * sin(vUv.y * 900.0);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

function tune(uniforms: Record<string, THREE.IUniform>, stage: Stage, dt: number): void {
  const car = stage.driving ? myCar(stage.session) : null
  const toward = (name: string, goal: number) => {
    uniforms[name].value += (goal - uniforms[name].value) * Math.min(1, dt * 6)
  }
  uniforms.uTime.value = time.value
  uniforms.uSting.value = stage.sting
  toward('uFast', car ? Math.min(1.4, car.speed / TOP) : 0.3)
  toward('uHot', car && (car.boost > 0 || car.star > 0) ? 1 : 0)
  toward('uDazed', car && car.dazed > 0 ? 1 : 0)
}

export function Lens({ stage }: { stage: Stage }) {
  const { gl, scene, camera, size } = useThree()
  const { composer, television } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
    const composer = new EffectComposer(gl, target)
    const television = new ShaderPass(TELEVISION)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.35, 0.85))
    composer.addPass(television)
    composer.addPass(new OutputPass())
    return { composer, television }
  }, [gl, scene, camera])

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio())
    composer.setSize(size.width, size.height)
  }, [composer, gl, size])
  useEffect(() => () => composer.dispose(), [composer])

  // Above zero, which is how R3F is told somebody else is doing the drawing.
  useFrame((_, dt) => {
    tune(television.uniforms, stage, dt)
    composer.render(dt)
  }, 1)
  return null
}
