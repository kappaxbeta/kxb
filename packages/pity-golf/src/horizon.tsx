'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Hole } from './hole'
import { COLOURWAYS, color, FOG_GLSL, fogUniforms, neonTime, SKY } from './palette'
import { between, seeded } from './random'
import { sunAzimuth } from './sky'

/**
 * Everything between the course and the sky.
 *
 * Far below the slab, a glowing grid floor runs off to the horizon and
 * slides slowly toward you out of the sun - the void the pits drop into. A
 * ring of wireframe mountains stands round the edge of the world, grown from
 * the course's seed like the holes are, with a valley always open under the
 * sun. And a few wireframe solids drift and turn in the air, because it would
 * not be vaporwave without them.
 */

const VOID_Y = -7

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
  uniform vec2 uFlow;
  varying vec3 vWorld;
  ${FOG_GLSL}
  void main() {
    vec2 cell = (vWorld.xz - uFlow * uTime * 2.0) / 3.0;
    vec2 w = fwidth(cell);
    vec2 g = abs(fract(cell - 0.5) - 0.5) / max(w, 1e-4);
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    float fade = 1.0 - smoothstep(30.0, 200.0, length(vWorld.xz - cameraPosition.xz));
    vec3 col = uBase + uLine * line * 0.6 * fade;
    gl_FragColor = vec4(fogged(col, vWorld), 1.0);
  }
`

const MOUNTAIN_VERTEX = /* glsl */ `
  attribute float aAngle;
  attribute float aLift;
  uniform float uSunAzimuth;
  varying float vLift;
  void main() {
    float off = abs(atan(sin(aAngle - uSunAzimuth), cos(aAngle - uSunAzimuth)));
    float valley = 0.12 + 0.88 * smoothstep(0.12, 0.7, off);
    vec3 p = position;
    p.y = ${VOID_Y.toFixed(1)} + aLift * valley;
    vLift = aLift * valley;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`
const MOUNTAIN_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uBright;
  varying float vLift;
  void main() {
    gl_FragColor = vec4(uColor * uBright * (0.35 + smoothstep(0.0, 30.0, vLift)), 1.0);
  }
`

/** Part the mountains under this hole's sun, and wear its colour. */
function faceSun(fill: THREE.ShaderMaterial, wire: THREE.ShaderMaterial, hole: Hole): void {
  const azimuth = sunAzimuth(hole)
  fill.uniforms.uSunAzimuth.value = azimuth
  wire.uniforms.uSunAzimuth.value = azimuth
  wire.uniforms.uColor.value.set(COLOURWAYS[hole.tint].edge)
}

/** The void's grid slides out of the sun, toward you. */
function flowFromSun(material: THREE.ShaderMaterial, hole: Hole): void {
  const azimuth = sunAzimuth(hole)
  material.uniforms.uFlow.value.set(-Math.cos(azimuth), -Math.sin(azimuth))
  material.uniforms.uLine.value.set(COLOURWAYS[hole.tint].edge)
}

function mountainRing(seed: number): THREE.BufferGeometry {
  const random = seeded(seed ^ 0x5eed)
  const AROUND = 160
  const ROWS = 6
  const peaks = Array.from({ length: 5 }, () => ({
    k: Math.floor(between(random, 2, 13)),
    amp: between(random, 2.5, 8),
    phase: random() * 6.28,
  }))
  const positions: number[] = []
  const angles: number[] = []
  const lifts: number[] = []
  const indices: number[] = []
  for (let row = 0; row <= ROWS; row += 1) {
    const t = row / ROWS
    const radius = 150 + t * 40
    for (let k = 0; k <= AROUND; k += 1) {
      const angle = (k / AROUND) * Math.PI * 2
      let ridge = 5
      for (const peak of peaks) ridge += peak.amp * Math.max(0, Math.sin(angle * peak.k + peak.phase))
      // A ridge rises from the front row and falls away behind the crest.
      const profile = Math.sin(t * Math.PI) ** 0.7
      positions.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
      angles.push(angle)
      lifts.push(ridge * profile * (0.85 + 0.3 * random()))
      if (row < ROWS && k < AROUND) {
        const a = row * (AROUND + 1) + k
        const b = a + AROUND + 1
        indices.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aAngle', new THREE.Float32BufferAttribute(angles, 1))
  geometry.setAttribute('aLift', new THREE.Float32BufferAttribute(lifts, 1))
  geometry.setIndex(indices)
  return geometry
}

function Mountains({ seed, hole }: { seed: number; hole: Hole }) {
  const geometry = useMemo(() => mountainRing(seed), [seed])
  const materials = useMemo(() => {
    const make = (hex: string, bright: number, wireframe: boolean) =>
      new THREE.ShaderMaterial({
        vertexShader: MOUNTAIN_VERTEX,
        fragmentShader: MOUNTAIN_FRAGMENT,
        uniforms: {
          uSunAzimuth: { value: 0 },
          uColor: { value: color(hex) },
          uBright: { value: bright },
        },
        wireframe,
        polygonOffset: !wireframe,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    return {
      fill: make(SKY.zenith, 1, false),
      wire: make(COLOURWAYS[0].edge, 1.6, true),
    }
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(
    () => () => {
      materials.fill.dispose()
      materials.wire.dispose()
    },
    [materials],
  )
  useEffect(() => faceSun(materials.fill, materials.wire, hole), [hole, materials])

  return (
    <group>
      <mesh geometry={geometry} material={materials.fill} frustumCulled={false} />
      <mesh geometry={geometry} material={materials.wire} frustumCulled={false} />
    </group>
  )
}

function VoidFloor({ hole }: { hole: Hole }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GRID_VERTEX,
        fragmentShader: GRID_FRAGMENT,
        uniforms: {
          uTime: neonTime,
          uLine: { value: color(COLOURWAYS[0].edge) },
          uBase: { value: color(SKY.zenith) },
          uFlow: { value: new THREE.Vector2(1, 0) },
          ...fogUniforms(),
        },
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => flowFromSun(material, hole), [hole, material])
  return (
    <mesh material={material} position={[0, VOID_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[700, 700]} />
    </mesh>
  )
}

function Drifters({ seed }: { seed: number }) {
  const group = useRef<THREE.Group>(null)
  const shapes = useMemo(() => {
    const random = seeded(seed ^ 0xd21f7)
    const kinds = [
      () => new THREE.IcosahedronGeometry(1, 0),
      () => new THREE.OctahedronGeometry(1, 0),
      () => new THREE.TorusGeometry(1, 0.35, 6, 14),
      () => new THREE.TetrahedronGeometry(1, 0),
    ]
    return Array.from({ length: 8 }, (_, index) => {
      const angle = random() * Math.PI * 2
      const distance = between(random, 28, 70)
      return {
        geometry: kinds[index % kinds.length](),
        position: [Math.cos(angle) * distance, between(random, 3, 22), Math.sin(angle) * distance] as const,
        size: between(random, 1.2, 4),
        spin: between(random, 0.05, 0.25),
        tint: color(index % 2 ? COLOURWAYS[0].contour : COLOURWAYS[0].edge).multiplyScalar(1.4),
      }
    })
  }, [seed])
  useEffect(() => () => shapes.forEach((shape) => shape.geometry.dispose()), [shapes])
  useFrame((_, delta) => {
    group.current?.children.forEach((child, index) => {
      child.rotation.x += delta * shapes[index].spin
      child.rotation.y += delta * shapes[index].spin * 0.7
    })
  })
  return (
    <group ref={group}>
      {shapes.map((shape, index) => (
        <mesh key={index} geometry={shape.geometry} position={[...shape.position]} scale={shape.size}>
          <meshBasicMaterial color={shape.tint} wireframe transparent opacity={0.7} fog={false} />
        </mesh>
      ))}
    </group>
  )
}

export function Horizon({ seed, hole }: { seed: number; hole: Hole }) {
  return (
    <group>
      <VoidFloor hole={hole} />
      <Mountains seed={seed} hole={hole} />
      <Drifters seed={seed} />
    </group>
  )
}
