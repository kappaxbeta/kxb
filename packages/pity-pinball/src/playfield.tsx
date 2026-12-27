'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { easeUniform } from './glow'
import { HUE_GLSL, holoTime } from './palette'
import type { Session } from './session'
import { at } from './space'
import { ARCH, LANE, SUN } from './table'

/**
 * The glass: the playfield's printed art, all of it one shader.
 *
 * A hyperwave print on black - a striped sun under the saucer, a wireframe
 * mountain range under the arch, a rainbow grid - with a holographic foil
 * over the whole sheet, an iridescence that slides with the camera so the
 * table looks printed on a trading card. Lighting the sun brightens the
 * print's sun and sets it breathing; HYPERWAVE sets the grid running toward
 * the drain like a road.
 *
 * Worked out in table units (`vTable`), so the shader reads the same numbers
 * as ./table and nothing has to be re-measured in world space.
 */

const VERTEX = /* glsl */ `
varying vec2 vTable;
varying vec3 vPosW;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosW = world.xyz;
  vTable = vec2(world.x, -world.z);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uSunLit;
uniform float uHyper;
uniform vec2 uSun;
uniform vec3 uArch;
uniform float uLaneInner;
varying vec2 vTable;
varying vec3 vPosW;
${HUE_GLSL}

float line(float value, float width) {
  float d = abs(fract(value - 0.5) - 0.5) / fwidth(value);
  return 1.0 - smoothstep(width - 1.0, width + 1.0, d);
}

void main() {
  vec2 p = vTable;
  bool inArch = p.y < uArch.y || distance(p, uArch.xy) < uArch.z;
  if (!inArch) discard;

  vec3 ink = mix(vec3(0.012, 0.004, 0.05), vec3(0.05, 0.015, 0.14), smoothstep(-1.0, 19.0, p.y));
  vec3 col = ink;

  // The grid: a road in HYPERWAVE, a quiet lattice otherwise.
  float run = uTime * 4.0 * uHyper;
  float grid = max(line(p.x, 0.6), line(p.y + run, 0.6));
  vec3 gridHue = hue(fract(p.y * 0.03 + p.x * 0.02 + uTime * 0.04));
  col += gridHue * grid * (0.08 + 0.35 * uHyper);

  // The sun: vaporwave stripes cut through its lower half, thicker toward the bottom.
  vec2 s = p - uSun;
  float radius = 2.5;
  float d = length(s);
  float v = s.y / radius;
  float stripe = v < 0.15 ? step(0.5 + (0.15 - v) * 1.2, fract(v * 7.0 + uTime * 0.3)) : 1.0;
  float disc = (1.0 - smoothstep(radius - 0.03, radius + 0.03, d)) * stripe;
  vec3 sunCol = mix(vec3(1.0, 0.17, 0.84), vec3(1.0, 0.9, 0.36), smoothstep(-radius, radius, s.y));
  float breathe = 0.75 + 0.25 * sin(uTime * 4.0);
  float sunPower = mix(0.35, 1.25 * breathe, uSunLit);
  col += sunCol * disc * sunPower;
  col += sunCol * exp(-max(d - radius, 0.0) * 1.4) * 0.08 * (1.0 + uSunLit * 2.0);

  // Mountains under the arch: a wireframe range, cyan on violet.
  float ridge = uArch.y + 1.3 + 0.9 * abs(fract(p.x * 0.33) - 0.5) * 2.0 + 0.5 * abs(fract(p.x * 0.71 + 0.3) - 0.5);
  float ridgeLine = 1.0 - smoothstep(0.0, 0.07, abs(p.y - ridge));
  float below = step(p.y, ridge) * step(uArch.y + 0.3, p.y);
  col += vec3(0.13, 0.9, 1.0) * ridgeLine * 0.9;
  col += vec3(0.35, 0.1, 0.8) * below * 0.12 * (0.6 + 0.4 * line(p.x * 2.0 + p.y, 0.5));

  // The plunger lane: a runway of chevrons.
  if (p.x > uLaneInner && p.y < uArch.y) {
    float chevron = step(0.75, fract(p.y * 0.8 - abs(p.x - uLaneInner - 0.4) * 0.8 - uTime * 1.5));
    col += vec3(1.0, 0.75, 0.25) * chevron * 0.25;
  }

  // Drain: the glass goes dark toward the bottom edge.
  col *= smoothstep(-1.2, 2.0, p.y) * 0.85 + 0.15;

  // Holographic foil over everything: a rainbow that slides with where you look from.
  vec3 view = normalize(cameraPosition - vPosW);
  float foil = fract(dot(view, vec3(0.6, 0.3, 0.75)) * 2.2 + p.x * 0.05 + p.y * 0.035);
  col += hue(foil) * 0.07;

  gl_FragColor = vec4(col, 1.0);
}
`

export function Playfield({ session }: { session: Session }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uTime: holoTime,
          uSunLit: { value: 0 },
          uHyper: { value: 0 },
          uSun: { value: new THREE.Vector2(SUN.x, SUN.y) },
          uArch: { value: new THREE.Vector3(ARCH.x, ARCH.y, ARCH.r) },
          uLaneInner: { value: LANE.inner },
        },
      }),
    [],
  )

  useEffect(() => () => material.dispose(), [material])

  useFrame((_, delta) => {
    easeUniform(material.uniforms.uSunLit, session.sunLit || session.hyperwave > 0 ? 1 : 0, delta, 5)
    easeUniform(material.uniforms.uHyper, session.hyperwave > 0 ? 1 : 0, delta, 5)
  })

  const width = LANE.outer + 5.6
  const length = ARCH.y + ARCH.r + 2
  const [x, , z] = at(0.4, length / 2 - 1.5)
  return (
    <mesh position={[x, 0, z]} rotation={[-Math.PI / 2, 0, 0]} material={material}>
      <planeGeometry args={[width, length]} />
    </mesh>
  )
}
