'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

/**
 * The glow. Neon is mostly this.
 *
 * Three's own bloom, so no new package: render the scene into a half-float
 * target, blur everything brighter than the threshold at half resolution, add
 * it back, then tone-map once at the end (OutputPass) - which is also why the
 * hand-written shaders here can return colours past 1 and trust them to come
 * out as light rather than clipped white.
 *
 * Taking over the frame is `useFrame` at priority 1: R3F stops drawing on its
 * own as soon as anything subscribes with a priority above zero.
 */
export function Bloom({ strength = 0.55 }: { strength?: number }) {
  const { gl, scene, camera, size } = useThree()

  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
    })
    const made = new EffectComposer(gl, target)
    made.addPass(new RenderPass(scene, camera))
    made.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), strength, 0.45, 0.8))
    made.addPass(new OutputPass())
    return made
  }, [gl, scene, camera, strength])

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio())
    composer.setSize(size.width, size.height)
  }, [composer, gl, size])

  useEffect(() => () => composer.dispose(), [composer])

  useFrame((_, delta) => composer.render(delta), 1)
  return null
}
