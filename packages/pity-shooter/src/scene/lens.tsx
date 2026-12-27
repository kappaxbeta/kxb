'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { mine } from '../net'
import { MAX_HEALTH, secondsLeft } from '../rules'
import { THINGS, time } from './palette'
import type { Stage } from './stage'

/**
 * The glass between you and the island.
 *
 * Bloom first, because neon is mostly bloom. Then one pass of its own that is
 * how you feel things without reading them: the edges go red and the colours
 * come apart when you are hit, burn orange in overdrive, streak in haste, and
 * drain when there is not much of you left or none at all.
 *
 * Taking the frame over is `useFrame` at priority 1: R3F stops drawing on its
 * own as soon as anything subscribes above zero.
 */

const FEELING = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uSting: { value: 0 },
    uOver: { value: 0 },
    uHaste: { value: 0 },
    uDrained: { value: 0 },
    uSplit: { value: 0 },
    uHot: { value: new THREE.Color(THINGS.overdrive) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uSting;
    uniform float uOver;
    uniform float uHaste;
    uniform float uDrained;
    uniform float uSplit;
    uniform vec3 uHot;
    varying vec2 vUv;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      vec2 mid = vUv - 0.5;
      float r = length(mid);
      vec2 off = mid * r * uSplit;
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);

      float edge = smoothstep(0.32, 0.78, r);
      col *= 1.0 - edge * 0.45;
      col = mix(col, vec3(dot(col, vec3(0.3, 0.6, 0.1))), uDrained * 0.75);
      col += vec3(1.0, 0.07, 0.16) * edge * uSting * 0.75;
      col += uHot * edge * uOver * (0.32 + 0.12 * sin(uTime * 9.0));

      if (uHaste > 0.01) {
        float around = atan(mid.y, mid.x) * 26.0;
        float lane = floor(around);
        float seed = hash(lane + 3.0);
        float run = fract(seed * 7.0 - uTime * (2.2 + seed * 2.0));
        float streak = smoothstep(0.42, 0.7, r) * step(0.72, seed) * smoothstep(0.0, 0.3, run) * smoothstep(1.0, 0.5, run);
        streak *= 1.0 - abs(fract(around) - 0.5) * 2.0;
        col += vec3(1.0, 0.9, 0.5) * streak * uHaste * 0.3;
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

/** What the glass should be showing now. A function, so nothing in React is being written to. */
function tint(uniforms: Record<string, THREE.IUniform>, stage: Stage, dt: number): void {
  const you = mine(stage.session)
  const { match } = stage.session
  const on = stage.eyes && you !== null && match.phase !== 'over'
  const ease = Math.min(1, dt * 7)
  const toward = (name: string, goal: number) => {
    uniforms[name].value += (goal - uniforms[name].value) * ease
  }
  const left = (kind: 'overdrive' | 'haste') => (on && you.alive ? Math.min(1, secondsLeft(you, kind, match.now)) : 0)
  uniforms.uTime.value = time.value
  uniforms.uSting.value = on ? stage.sting : 0
  uniforms.uSplit.value = 0.005 + (on ? stage.trauma * 0.09 + stage.sting * 0.05 : 0)
  toward('uOver', left('overdrive'))
  toward('uHaste', left('haste'))
  const weak = on ? (you.alive ? Math.max(0, 1 - you.health / (MAX_HEALTH * 0.35)) * 0.6 : 1) : 0
  toward('uDrained', weak)
}

export function Lens({ stage }: { stage: Stage }) {
  const { gl, scene, camera, size } = useThree()

  const { composer, feeling } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
    const composer = new EffectComposer(gl, target)
    const feeling = new ShaderPass(FEELING)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.35, 0.82))
    composer.addPass(feeling)
    composer.addPass(new OutputPass())
    return { composer, feeling }
  }, [gl, scene, camera])

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio())
    composer.setSize(size.width, size.height)
  }, [composer, gl, size])
  useEffect(() => () => composer.dispose(), [composer])

  useFrame((_, dt) => {
    tint(feeling.uniforms, stage, dt)
    composer.render(dt)
  }, 1)
  return null
}
