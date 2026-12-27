'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  HUE_GLSL,
  holoLineMaterial,
  holoMaterial,
  holoTime,
} from './holo-material'
import { HEAD_PIN_Z, PIT_Z } from './lane'

/**
 * Everything that is not the lane: a holographic void.
 *
 * The lane floats. Below it, a grid floor of light runs off to the horizon
 * with rings pulsing outward from the pins; around it, wireframe solids hang
 * and turn; light pillars march down both sides like the lane's own columns;
 * a slow drift of sparks rises through all of it; and the pin deck is framed
 * by three turning rings, a portal you are bowling into.
 *
 * Nothing here is interactive and nothing here is lit. It is all additive
 * light on a near-black sky, which is what makes it read as projection rather
 * than as objects - and also what keeps it cheap enough to draw twice a frame
 * at headset resolution.
 */

/** A small deterministic generator, so the arrangement is the same on every visit. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

const GRID_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec3 vPosW;
${HUE_GLSL}
float line(float coord, float width) {
  float f = abs(fract(coord) - 0.5);
  return smoothstep(0.5 - width, 0.5, f);
}
void main() {
  vec2 p = vPosW.xz;
  float grid = max(line(p.x, 0.02), line(p.y, 0.02));
  float fine = max(line(p.x * 4.0, 0.03), line(p.y * 4.0, 0.03)) * 0.25;
  float d = distance(p, vec2(0.0, ${(HEAD_PIN_Z - 0.5).toFixed(2)}));
  float rings = pow(0.5 + 0.5 * sin(d * 1.4 - uTime * 2.2), 30.0);
  float fade = exp(-length(p - vec2(0.0, -8.0)) * 0.045);
  vec3 colour = hue(fract(d * 0.02 - uTime * 0.03 + p.x * 0.01));
  float glow = (grid * 0.8 + fine + rings * 0.9) * fade;
  gl_FragColor = vec4(colour * glow, 1.0);
}
`

const SKY_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec3 vPosW;
${HUE_GLSL}
void main() {
  vec3 dir = normalize(vPosW);
  float up = dir.y * 0.5 + 0.5;
  vec3 colour = mix(vec3(0.05, 0.02, 0.1), vec3(0.0, 0.0, 0.015), smoothstep(0.45, 1.0, up));
  // A faint aurora band low over the far end of the lane.
  float band = exp(-pow((dir.y - 0.12 - 0.04 * sin(dir.x * 6.0 + uTime * 0.3)) * 9.0, 2.0));
  colour += hue(fract(dir.x * 0.4 + uTime * 0.02)) * band * 0.22 * smoothstep(0.0, -0.6, dir.z);
  gl_FragColor = vec4(colour, 1.0);
}
`

const WORLD_VERTEX = /* glsl */ `
varying vec3 vPosW;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosW = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

/** Spin, bob and drift for the floating solids, written from the frame loop. */
function drift(group: THREE.Group, solids: readonly Solid[], seconds: number): void {
  group.children.forEach((child, index) => {
    const solid = solids[index]
    if (!solid) return
    child.rotation.x = seconds * solid.spin * 0.7 + solid.phase
    child.rotation.y = seconds * solid.spin + solid.phase
    child.position.y = solid.y + Math.sin(seconds * 0.6 + solid.phase) * 0.25
  })
}

function turnRings(group: THREE.Group, seconds: number): void {
  group.children.forEach((ring, index) => {
    ring.rotation.z = seconds * (0.2 + index * 0.13) * (index % 2 ? -1 : 1)
    ring.rotation.x = Math.sin(seconds * 0.3 + index) * 0.15
  })
}

function rise(points: THREE.Points, seconds: number): void {
  const position = points.geometry.getAttribute('position') as THREE.BufferAttribute
  const array = position.array as Float32Array
  for (let index = 1; index < array.length; index += 3) {
    array[index] += 0.004
    if (array[index] > 9) array[index] = -0.3
  }
  position.needsUpdate = true
  points.rotation.y = Math.sin(seconds * 0.05) * 0.05
}

type Solid = {
  kind: 'ico' | 'octa' | 'knot' | 'torus' | 'dodeca'
  x: number
  y: number
  z: number
  scale: number
  spin: number
  phase: number
  hue: number
}

const KINDS: Solid['kind'][] = ['ico', 'octa', 'knot', 'torus', 'dodeca']

function geometryFor(kind: Solid['kind']): THREE.BufferGeometry {
  switch (kind) {
    case 'ico':
      return new THREE.IcosahedronGeometry(1, 0)
    case 'octa':
      return new THREE.OctahedronGeometry(1, 0)
    case 'knot':
      return new THREE.TorusKnotGeometry(0.7, 0.2, 80, 10)
    case 'torus':
      return new THREE.TorusGeometry(0.8, 0.22, 10, 28)
    case 'dodeca':
      return new THREE.DodecahedronGeometry(1, 0)
  }
}

export function HoloWorld() {
  const grid = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WORLD_VERTEX,
        fragmentShader: GRID_FRAGMENT,
        uniforms: { uTime: holoTime },
      }),
    [],
  )
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WORLD_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        uniforms: { uTime: holoTime },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  )
  const pillar = useMemo(() => holoMaterial({ hue: 0.55, opacity: 0.8, scan: 0.7 }), [])
  const ring = useMemo(() => holoLineMaterial(0.8, 1), [])

  const solids = useMemo<Solid[]>(() => {
    const random = seeded(7)
    return Array.from({ length: 26 }, (_, index) => {
      const side = index % 2 ? 1 : -1
      return {
        kind: KINDS[index % KINDS.length],
        x: side * (2.6 + random() * 9),
        y: 0.8 + random() * 6,
        z: 3 - random() * 32,
        scale: 0.25 + random() * 0.8,
        spin: 0.1 + random() * 0.4,
        phase: random() * Math.PI * 2,
        hue: random(),
      }
    })
  }, [])

  const solidParts = useMemo(
    () =>
      solids.map((solid) => {
        const geometry = geometryFor(solid.kind)
        return {
          geometry,
          edges: new THREE.EdgesGeometry(geometry, 1),
          fill: holoMaterial({ hue: solid.hue, opacity: 0.55 }),
          line: holoLineMaterial(solid.hue, 0.85),
        }
      }),
    [solids],
  )

  const sparks = useMemo(() => {
    const random = seeded(11)
    const count = 700
    const positions = new Float32Array(count * 3)
    const colours = new Float32Array(count * 3)
    const colour = new THREE.Color()
    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (random() - 0.5) * 30
      positions[index * 3 + 1] = random() * 9 - 0.3
      positions[index * 3 + 2] = 6 - random() * 34
      colour.setHSL(random(), 1, 0.65, THREE.SRGBColorSpace)
      colours.set([colour.r, colour.g, colour.b], index * 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
    return geometry
  }, [])

  // Round, soft sparks. A bare points material draws squares, which up close
  // read as a rendering glitch rather than a light.
  const dot = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const context = canvas.getContext('2d')!
    const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32)
    glow.addColorStop(0, 'rgba(255,255,255,1)')
    glow.addColorStop(0.35, 'rgba(255,255,255,0.6)')
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = glow
    context.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(canvas)
  }, [])

  useEffect(
    () => () => {
      dot.dispose()
      grid.dispose()
      sky.dispose()
      pillar.dispose()
      ring.dispose()
      sparks.dispose()
      for (const part of solidParts) {
        part.geometry.dispose()
        part.edges.dispose()
        part.fill.dispose()
        part.line.dispose()
      }
    },
    [dot, grid, sky, pillar, ring, sparks, solidParts],
  )

  const floating = useRef<THREE.Group>(null)
  const rings = useRef<THREE.Group>(null)
  const points = useRef<THREE.Points>(null)

  useFrame((state) => {
    const seconds = state.clock.elapsedTime
    if (floating.current) drift(floating.current, solids, seconds)
    if (rings.current) turnRings(rings.current, seconds)
    if (points.current) rise(points.current, seconds)
  })

  return (
    <group>
      <mesh material={sky}>
        <sphereGeometry args={[90, 32, 16]} />
      </mesh>

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.6, -8]} material={grid}>
        <planeGeometry args={[140, 140]} />
      </mesh>

      {/* Columns of light down both sides. */}
      {Array.from({ length: 7 }, (_, index) =>
        [-1, 1].map((side) => (
          <mesh
            key={`${index}:${side}`}
            position={[side * 2.4, 2, 2 - index * 3.6]}
            material={pillar}
          >
            <cylinderGeometry args={[0.06, 0.06, 5.2, 12, 1, true]} />
          </mesh>
        )),
      )}

      {/* The portal round the deck. */}
      <group ref={rings} position={[0, 0.9, PIT_Z + 0.2]}>
        {[1.5, 1.75, 2.05].map((radius) => (
          <mesh key={radius} material={ring}>
            <torusGeometry args={[radius, 0.012, 8, 96]} />
          </mesh>
        ))}
      </group>

      <group ref={floating}>
        {solids.map((solid, index) => (
          <group key={index} position={[solid.x, solid.y, solid.z]} scale={solid.scale}>
            <mesh geometry={solidParts[index].geometry} material={solidParts[index].fill} />
            <lineSegments geometry={solidParts[index].edges} material={solidParts[index].line} />
          </group>
        ))}
      </group>

      <points ref={points} geometry={sparks}>
        <pointsMaterial
          map={dot}
          alphaTest={0.01}
          size={0.06}
          vertexColors
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}
