'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { DMD } from './dmd-font'
import { paint } from './dmd'
import { setUniform } from './glow'
import { HUE_GLSL, holoTime } from './palette'
import type { Session } from './session'

/**
 * The dot-matrix display itself: ./dmd's raster on a plate of round dots.
 *
 * The raster is a 128×32 texture sampled nearest, and the shader draws each
 * texel as a soft round dot with a dim ghost of the unlit ones behind it -
 * the look of a real plasma DMD, which is mostly the gaps. Amber like an old
 * machine; in HYPERWAVE the dots run through the rainbow instead.
 */

const FRAGMENT = /* glsl */ `
uniform sampler2D uDots;
uniform float uTime;
uniform float uHyper;
varying vec2 vUv;
${HUE_GLSL}
void main() {
  vec2 grid = vec2(${DMD.width}.0, ${DMD.height}.0);
  vec2 cell = fract(vUv * grid) - 0.5;
  float bead = smoothstep(0.46, 0.3, length(cell));
  float on = texture2D(uDots, vUv).r;
  vec3 amber = mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.78, 0.25), vUv.y);
  vec3 rainbow = hue(fract(vUv.x * 0.8 - uTime * 0.5)) * 1.2;
  vec3 lit = mix(amber, rainbow, uHyper) * 2.2;
  vec3 col = mix(vec3(0.05, 0.02, 0.03), lit, on) * bead;
  gl_FragColor = vec4(col + vec3(0.01, 0.0, 0.02), 1.0);
}
`

/** Copy the one-byte raster into the texture's red channel. Module level: see ./glow. */
function upload(texture: THREE.DataTexture, dots: Uint8Array): void {
  const data = texture.image.data as Uint8Array
  // The texture's rows run bottom-up; the raster's top-down.
  for (let row = 0; row < DMD.height; row += 1) {
    const from = row * DMD.width
    const to = (DMD.height - 1 - row) * DMD.width
    for (let column = 0; column < DMD.width; column += 1) data[(to + column) * 4] = dots[from + column]
  }
  texture.needsUpdate = true
}

export function Display({
  session,
  attract,
  width,
}: {
  session: Session
  attract: boolean
  width: number
}) {
  const { texture, material, dots } = useMemo(() => {
    const made = new THREE.DataTexture(new Uint8Array(DMD.width * DMD.height * 4), DMD.width, DMD.height)
    made.magFilter = THREE.NearestFilter
    made.minFilter = THREE.NearestFilter
    return {
      texture: made,
      dots: new Uint8Array(DMD.width * DMD.height),
      material: new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: FRAGMENT,
        uniforms: { uDots: { value: made }, uTime: holoTime, uHyper: { value: 0 } },
        toneMapped: false,
      }),
    }
  }, [])
  useEffect(
    () => () => {
      texture.dispose()
      material.dispose()
    },
    [texture, material],
  )

  useFrame(() => {
    paint(dots, session, attract)
    upload(texture, dots)
    setUniform(material.uniforms.uHyper, session.hyperwave > 0 ? 1 : 0)
  })

  return (
    <mesh material={material}>
      <planeGeometry args={[width, width / 4]} />
    </mesh>
  )
}
