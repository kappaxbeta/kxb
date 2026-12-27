'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { FOG, HUE_GLSL, holoTime } from './palette'

/**
 * The hyperwave void the machine floats in: a neon grid floor far below,
 * running away to a striped sun on the horizon, and a sky of stars.
 *
 * All of it is decoration at a distance, so all of it is cheap - one plane,
 * one disc, one cloud of points - and it fogs into the same violet the
 * renderer clears to, so there is no edge to the world anywhere you can see.
 */

const FLOOR_Y = -16

const FLOOR_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uFog;
varying vec3 vPosW;
${HUE_GLSL}
float line(float value) {
  float d = abs(fract(value - 0.5) - 0.5) / fwidth(value);
  return 1.0 - min(d, 1.0);
}
void main() {
  vec2 p = vPosW.xz / 4.0;
  p.y += uTime * 0.6;
  float grid = max(line(p.x), line(p.y));
  vec3 col = hue(fract(0.83 + vPosW.x * 0.004 + uTime * 0.02)) * grid * 1.4;
  float far = smoothstep(30.0, 150.0, length(vPosW.xz - cameraPosition.xz));
  gl_FragColor = vec4(mix(col + vec3(0.02, 0.0, 0.06), uFog, far), 1.0);
}
`

const SUN_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 p = vUv - 0.5;
  float d = length(p);
  if (d > 0.5) discard;
  float y = vUv.y;
  float stripes = y < 0.55 ? step(0.35 + (0.55 - y) * 1.6, fract(y * 16.0 + uTime * 0.15)) : 1.0;
  if (stripes < 0.5) discard;
  vec3 col = mix(vec3(1.0, 0.18, 0.7), vec3(1.0, 0.85, 0.35), smoothstep(0.1, 0.9, y));
  gl_FragColor = vec4(col * 1.3, 1.0);
}
`

const VERTEX = /* glsl */ `
varying vec3 vPosW;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosW = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const STARS = 700

export function Void() {
  const { floor, sun, stars, starMaterial } = useMemo(() => {
    const positions = new Float32Array(STARS * 3)
    // A fixed scatter (golden-angle spiral on a dome), so every visit has the same sky.
    for (let index = 0; index < STARS; index += 1) {
      const t = (index + 0.5) / STARS
      const polar = Math.acos(1 - t * 0.9)
      const around = index * 2.399963
      const radius = 160
      positions.set(
        [
          Math.sin(polar) * Math.cos(around) * radius,
          Math.cos(polar) * radius * 0.7 - 10,
          Math.sin(polar) * Math.sin(around) * radius,
        ],
        index * 3,
      )
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    return {
      floor: new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FLOOR_FRAGMENT,
        uniforms: { uTime: holoTime, uFog: { value: new THREE.Color(FOG.color) } },
      }),
      sun: new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: SUN_FRAGMENT,
        uniforms: { uTime: holoTime },
        fog: false,
        toneMapped: false,
      }),
      stars: geometry,
      starMaterial: new THREE.PointsMaterial({
        color: new THREE.Color(1.4, 1.3, 1.8),
        size: 0.6,
        sizeAttenuation: true,
        fog: false,
        toneMapped: false,
      }),
    }
  }, [])
  useEffect(
    () => () => {
      floor.dispose()
      sun.dispose()
      stars.dispose()
      starMaterial.dispose()
    },
    [floor, sun, stars, starMaterial],
  )

  return (
    <group>
      <mesh position={[0, FLOOR_Y, -40]} rotation={[-Math.PI / 2, 0, 0]} material={floor}>
        <planeGeometry args={[400, 300]} />
      </mesh>
      <mesh position={[0, 6, -150]} material={sun}>
        <planeGeometry args={[90, 90]} />
      </mesh>
      <points geometry={stars} material={starMaterial} />
    </group>
  )
}
