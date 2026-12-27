'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Hole } from './hole'
import { color, neonTime, SKY } from './palette'

/**
 * The sunset: a gradient dome, a few stars, and the striped sun.
 *
 * All one shader on a sphere that follows the camera, drawn at the far plane
 * so nothing can be behind it. The sun sits low over wherever the current
 * hole's cup is from its tee - you are always putting into the sunset - and
 * its lower half is cut by the bands that slide downward, which is the single
 * most vaporwave thing there is.
 */

const VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = clip.xyww;
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uHigh;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uSunTop;
  uniform vec3 uSunBottom;
  uniform vec3 uSun;
  varying vec3 vDirection;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 d = normalize(vDirection);
    float y = d.y;

    vec3 col = mix(uHorizon, uHigh, smoothstep(0.0, 0.22, y));
    col = mix(col, uZenith, smoothstep(0.22, 0.85, y));
    col += uGlow * exp(-abs(y) * 16.0) * 0.55;
    if (y < 0.0) col = mix(uHorizon * 0.5, uZenith, smoothstep(0.0, -0.25, y));

    // Stars, only up where the sunset has faded.
    vec3 cell = d * 260.0;
    float seed = hash(floor(cell));
    float star = step(0.9965, seed) * smoothstep(0.42, 0.0, length(fract(cell) - 0.5));
    star *= smoothstep(0.12, 0.4, y) * (0.6 + 0.4 * sin(uTime * (1.0 + seed * 3.0) + seed * 40.0));
    col += vec3(star) * 1.6;

    // The sun.
    float radius = 0.24;
    float angle = acos(clamp(dot(d, uSun), -1.0, 1.0));
    float v = (y - uSun.y) / radius;
    float disc = 1.0 - smoothstep(radius - 0.004, radius, angle);
    float band = fract(v * 6.0 + uTime * 0.12);
    float gap = clamp((0.15 - v) * 0.32, 0.0, 0.7);
    disc *= step(gap, band);
    vec3 sun = mix(uSunBottom, uSunTop, smoothstep(-0.9, 0.8, v)) * 1.25;
    col = mix(col, sun, disc);
    col += uSunBottom * exp(-max(angle - radius, 0.0) * 9.0) * 0.25 * (1.0 - disc);

    gl_FragColor = vec4(col, 1.0);
  }
`

/** Low over the cup, as seen from the tee. */
function placeSun(material: THREE.ShaderMaterial, hole: Hole): void {
  const azimuth = sunAzimuth(hole)
  const elevation = 0.13
  material.uniforms.uSun.value.set(
    Math.cos(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.sin(azimuth) * Math.cos(elevation),
  )
}

export function Sky({ hole }: { hole: Hole }) {
  const dome = useRef<THREE.Mesh>(null)
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uTime: neonTime,
          uZenith: { value: color(SKY.zenith) },
          uHigh: { value: color(SKY.high) },
          uHorizon: { value: color(SKY.horizon) },
          uGlow: { value: color(SKY.glow) },
          uSunTop: { value: color(SKY.sunTop) },
          uSunBottom: { value: color(SKY.sunBottom) },
          uSun: { value: new THREE.Vector3(1, 0.1, 0).normalize() },
        },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])

  useEffect(() => placeSun(material, hole), [hole, material])

  useFrame(({ camera }) => {
    dome.current?.position.copy(camera.position)
  })

  return (
    <mesh ref={dome} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[400, 48, 24]} />
    </mesh>
  )
}

/** The bearing from tee to cup: the sun sits on it, and the mountains part for it. */
export function sunAzimuth(hole: Hole): number {
  return Math.atan2(hole.cup.z - hole.tee.z, hole.cup.x - hole.tee.x)
}
