'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

/**
 * The glow. A hologram is mostly this - but only the lights should do it.
 *
 * Pity golf's bloom at golf's numbers (strength 0.7, threshold 0.8) washed
 * this table out: unlike a sunset, nearly everything here is an emitter drawn
 * past white and *added* - lamps at 2-3x, rings, holographic walls that show
 * through their own backs - so the halos stacked on one another and the
 * cabinet glowed as hard as the bumpers. So the threshold is 1.0: only what
 * is actually brighter than white blooms, lit plastic and chrome do not. The
 * strength is about half and the radius tighter, so two neighbouring lamps
 * keep two halos instead of merging into one haze.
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
export function Bloom({ strength = 0.38 }: { strength?: number }) {
  const { gl, scene, camera, size } = useThree()

  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
    })
    const made = new EffectComposer(gl, target)
    made.addPass(new RenderPass(scene, camera))
    made.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), strength, 0.3, 1.0))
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
