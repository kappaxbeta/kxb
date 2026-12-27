'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { color, HOLO, neonTime, TINTS } from './palette'
import { HALF } from './tower'

/**
 * Everything that is not the tower: the night it stands in.
 *
 * A dome of indigo with a striped sun sunk low behind the tower, a grid floor
 * that runs off to the horizon and slides toward you, the projector the tower
 * is a hologram *of* - a glowing ring on the floor with a thin cone of light
 * rising out of it - and a few wireframe solids turning in the air.
 *
 * The tower is a projection, and the projector is what says so: without it the
 * girders are a level floating in space; with it, they are being shown to you.
 */

const FLOOR_Y = -1.4

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = clip.xyww;
  }
`

const SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uHigh;
  uniform vec3 uHorizon;
  uniform vec3 uSunTop;
  uniform vec3 uSunBottom;
  varying vec3 vDirection;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 d = normalize(vDirection);
    float y = d.y;
    vec3 col = mix(uHorizon, uHigh, smoothstep(-0.02, 0.18, y));
    col = mix(col, uZenith, smoothstep(0.18, 0.8, y));
    if (y < 0.0) col = mix(uHorizon * 0.4, uZenith, smoothstep(0.0, -0.2, y));

    vec3 cell = d * 240.0;
    float seed = hash(floor(cell));
    float star = step(0.996, seed) * smoothstep(0.42, 0.0, length(fract(cell) - 0.5));
    star *= smoothstep(0.08, 0.35, y) * (0.55 + 0.45 * sin(uTime * (1.0 + seed * 3.0) + seed * 40.0));
    col += vec3(star) * 1.5;

    // The sun, straight behind the tower, half sunk, cut by sliding bands.
    vec3 sunAt = normalize(vec3(0.0, 0.1, -1.0));
    float radius = 0.16;
    float angle = acos(clamp(dot(d, sunAt), -1.0, 1.0));
    float v = (y - sunAt.y) / radius;
    float disc = 1.0 - smoothstep(radius - 0.004, radius, angle);
    float band = fract(v * 7.0 + uTime * 0.1);
    disc *= step(clamp((0.2 - v) * 0.3, 0.0, 0.75), band);
    vec3 sun = mix(uSunBottom, uSunTop, smoothstep(-0.9, 0.9, v)) * 0.85;
    col = mix(col, sun, disc);
    col += uSunBottom * exp(-max(angle - radius, 0.0) * 9.0) * 0.12 * (1.0 - disc);

    gl_FragColor = vec4(col, 1.0);
  }
`

function Sky() {
  const dome = useRef<THREE.Mesh>(null)
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        uniforms: {
          uTime: neonTime,
          uZenith: { value: color(HOLO.void) },
          uHigh: { value: color('#1d0752') },
          uHorizon: { value: color('#7a1070') },
          uSunTop: { value: color(HOLO.gold) },
          uSunBottom: { value: color(HOLO.pink) },
        },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ camera }) => dome.current?.position.copy(camera.position))
  return (
    <mesh ref={dome} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  )
}

const GRID_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const GRID_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLine;
  uniform vec3 uBase;
  uniform vec3 uFar;
  varying vec3 vWorld;
  void main() {
    vec2 cell = vec2(vWorld.x, vWorld.z - uTime * 1.5) / 2.0;
    vec2 w = fwidth(cell);
    vec2 g = abs(fract(cell - 0.5) - 0.5) / max(w, 1e-4);
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    // Measured from the tower, not the camera: the 2D camera stands a long way back.
    float reach = length(vWorld.xz);
    float fade = 1.0 - smoothstep(20.0, 160.0, reach);
    vec3 col = uBase + uLine * line * 0.9 * fade;
    col = mix(col, uFar, smoothstep(60.0, 260.0, reach));
    gl_FragColor = vec4(col, 1.0);
  }
`

function GridFloor({ tint }: { tint: number }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GRID_VERTEX,
        fragmentShader: GRID_FRAGMENT,
        uniforms: {
          uTime: neonTime,
          uLine: { value: color(TINTS[0].grid) },
          uBase: { value: color(HOLO.void) },
          uFar: { value: color('#3a0c4f') },
        },
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => {
    material.uniforms.uLine.value.set(TINTS[tint].grid)
  }, [material, tint])
  return (
    <mesh material={material} position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[900, 900]} />
    </mesh>
  )
}

/** The emitter under the tower: two rings on the floor and a faint cone of light. */
function Projector({ tint }: { tint: number }) {
  const ring = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (ring.current) ring.current.rotation.z += delta * 0.4
  })
  const hue = TINTS[tint].beam
  return (
    <group position={[0, FLOOR_Y + 0.02, 0]}>
      <group ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <ringGeometry args={[HALF + 0.6, HALF + 0.9, 96]} />
          <meshBasicMaterial color={color(hue, 2.2)} toneMapped={false} />
        </mesh>
        <mesh>
          <ringGeometry args={[HALF + 1.4, HALF + 1.5, 6, 1]} />
          <meshBasicMaterial color={color(HOLO.cyan, 1.6)} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 11, 0]}>
        <cylinderGeometry args={[HALF + 0.4, HALF + 0.9, 22, 48, 1, true]} />
        <meshBasicMaterial
          color={color(hue, 0.5)}
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}

const DRIFTERS = [
  { make: () => new THREE.IcosahedronGeometry(1, 0), at: [-24, 16, -30], size: 3, hue: HOLO.pink },
  { make: () => new THREE.OctahedronGeometry(1, 0), at: [26, 8, -36], size: 4, hue: HOLO.cyan },
  { make: () => new THREE.TorusGeometry(1, 0.35, 6, 14), at: [-30, 4, -50], size: 4.5, hue: HOLO.violet },
  { make: () => new THREE.TetrahedronGeometry(1, 0), at: [20, 24, -24], size: 2.5, hue: HOLO.mint },
  { make: () => new THREE.IcosahedronGeometry(1, 0), at: [40, 30, -70], size: 6, hue: HOLO.cyan },
  { make: () => new THREE.OctahedronGeometry(1, 0), at: [-42, 26, -60], size: 5, hue: HOLO.pink },
] as const

function Drifters() {
  const group = useRef<THREE.Group>(null)
  const geometries = useMemo(() => DRIFTERS.map((one) => one.make()), [])
  useEffect(() => () => geometries.forEach((geometry) => geometry.dispose()), [geometries])
  useFrame((_, delta) => {
    group.current?.children.forEach((child, index) => {
      child.rotation.x += delta * (0.08 + index * 0.03)
      child.rotation.y += delta * (0.12 + index * 0.02)
    })
  })
  return (
    <group ref={group}>
      {DRIFTERS.map((one, index) => (
        <mesh key={index} geometry={geometries[index]} position={[...one.at]} scale={one.size}>
          <meshBasicMaterial color={color(one.hue, 1.3)} wireframe transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  )
}

export function Backdrop({ tint }: { tint: number }) {
  return (
    <group>
      <Sky />
      <GridFloor tint={tint} />
      <Projector tint={tint} />
      <Drifters />
    </group>
  )
}
