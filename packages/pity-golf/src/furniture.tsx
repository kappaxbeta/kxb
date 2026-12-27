'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { wallMaterial } from './field-materials'
import { BALL_RADIUS, BAR_RADIUS, type Hole } from './hole'
import { COLOURWAYS, color, neonTime, SOLID } from './palette'
import { barAngle } from './physics'
import type { Session } from './session'
import { height } from './terrain'

/**
 * The things standing on a hole: posts, pits, boost strips and windmills.
 *
 * Their shapes come straight from the hole's data, the same numbers the
 * physics collides with. Posts flash when the ball bounces off them, pits
 * glow warm down their throat into the void, strips stream chevrons the way
 * they push, and windmills turn on the session's game clock - the clock the
 * physics turns them on, so the bar you see is the bar that hits you.
 */

function pitThroat(hole: Hole, pit: Hole['pits'][number]): THREE.BufferGeometry {
  const SIDES = 48
  const floor = height(hole, pit.x, pit.z) - 1.6
  const positions: number[] = []
  const rise: number[] = []
  const indices: number[] = []
  for (let k = 0; k <= SIDES; k += 1) {
    const angle = (k / SIDES) * Math.PI * 2
    const x = pit.x + Math.cos(angle) * pit.r
    const z = pit.z + Math.sin(angle) * pit.r
    positions.push(x, floor, z, x, height(hole, x, z) + 0.004, z)
    rise.push(0, 1)
    if (k < SIDES) indices.push(k * 2, k * 2 + 1, k * 2 + 3, k * 2, k * 2 + 3, k * 2 + 2)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aRise', new THREE.Float32BufferAttribute(rise, 1))
  geometry.setIndex(indices)
  return geometry
}

const PAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const PAD_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float across = abs(vUv.y - 0.5);
    float chevron = fract(vUv.x * 3.0 - across * 1.6 - uTime * 1.8);
    float arrow = smoothstep(0.0, 0.06, chevron) * (1.0 - smoothstep(0.32, 0.4, chevron));
    float border = 1.0 - smoothstep(0.0, 0.06, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
    gl_FragColor = vec4(uColor * (arrow * 1.6 + border * 1.2 + 0.08), 1.0);
  }
`

function padSheet(hole: Hole, pad: Hole['pads'][number]): THREE.BufferGeometry {
  const ALONG = 8
  const ACROSS = 4
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let j = 0; j <= ACROSS; j += 1) {
    for (let i = 0; i <= ALONG; i += 1) {
      const u = i / ALONG
      const v = j / ACROSS
      const along = (u - 0.5) * pad.length
      const across = (v - 0.5) * pad.width
      const x = pad.x + pad.dx * along - pad.dz * across
      const z = pad.z + pad.dz * along + pad.dx * across
      positions.push(x, height(hole, x, z) + 0.006, z)
      uvs.push(u, v)
      if (i < ALONG && j < ACROSS) {
        const a = j * (ALONG + 1) + i
        indices.push(a, a + ALONG + 1, a + 1, a + 1, a + ALONG + 1, a + ALONG + 2)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  return geometry
}

type BumperPart = {
  bumper: Hole['bumpers'][number]
  y: number
  ring: THREE.MeshBasicMaterial
  glow: { value: number }
}

/** A post the ball just bounced off lights up, then cools over a third of a second. */
function flash(parts: BumperPart[], session: Session, delta: number, hex: string): void {
  const bumped = session.hits.some((hit) => hit.kind === 'bumper')
  for (const part of parts) {
    const near =
      Math.hypot(session.ball.x - part.bumper.x, session.ball.z - part.bumper.z) < part.bumper.r + BALL_RADIUS + 0.04
    part.glow.value = bumped && near ? 1 : Math.max(0, part.glow.value - delta * 3)
    part.ring.color.set(hex).multiplyScalar(2 + part.glow.value * 5)
  }
}

function Bumpers({ hole, session }: { hole: Hole; session: Session }) {
  const colours = COLOURWAYS[hole.tint]
  const parts = useMemo<BumperPart[]>(
    () =>
      hole.bumpers.map((bumper) => ({
        bumper,
        y: height(hole, bumper.x, bumper.z),
        ring: new THREE.MeshBasicMaterial({
          color: color(colours.contour).multiplyScalar(2),
        }),
        glow: { value: 0 },
      })),
    [hole, colours],
  )
  const body = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: SOLID,
        roughness: 0.35,
        metalness: 0.2,
      }),
    [],
  )
  useEffect(() => () => parts.forEach((part) => part.ring.dispose()), [parts])
  useEffect(() => () => body.dispose(), [body])

  useFrame((_, delta) => flash(parts, session, delta, colours.contour))

  return parts.map(({ bumper, y, ring }, index) => (
    <group key={index} position={[bumper.x, y, bumper.z]}>
      <mesh material={body} position={[0, 0.09, 0]}>
        <cylinderGeometry args={[bumper.r, bumper.r * 1.08, 0.18, 32]} />
      </mesh>
      <mesh material={ring} position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bumper.r * 0.96, 0.02, 8, 40]} />
      </mesh>
      <mesh material={ring} position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bumper.r * 1.06, 0.012, 6, 40]} />
      </mesh>
    </group>
  ))
}

function Pits({ hole }: { hole: Hole }) {
  const throats = useMemo(() => hole.pits.map((pit) => pitThroat(hole, pit)), [hole])
  const material = useMemo(() => {
    const colours = COLOURWAYS[hole.tint]
    const made = wallMaterial({
      ...colours,
      edge: colours.warm,
      grid: colours.edge,
    })
    made.uniforms.uRailShare.value = 0.06
    return made
  }, [hole])
  useEffect(() => () => throats.forEach((throat) => throat.dispose()), [throats])
  useEffect(() => () => material.dispose(), [material])
  return throats.map((throat, index) => <mesh key={index} geometry={throat} material={material} />)
}

function Pads({ hole }: { hole: Hole }) {
  const sheets = useMemo(() => hole.pads.map((pad) => padSheet(hole, pad)), [hole])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PAD_VERTEX,
        fragmentShader: PAD_FRAGMENT,
        uniforms: {
          uTime: neonTime,
          uColor: { value: color(COLOURWAYS[hole.tint].contour) },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    [hole],
  )
  useEffect(() => () => sheets.forEach((sheet) => sheet.dispose()), [sheets])
  useEffect(() => () => material.dispose(), [material])
  return sheets.map((sheet, index) => <mesh key={index} geometry={sheet} material={material} renderOrder={1} />)
}

function Windmill({ hole, session, spinner }: { hole: Hole; session: Session; spinner: Hole['spinners'][number] }) {
  const bar = useRef<THREE.Group>(null)
  const colours = COLOURWAYS[hole.tint]
  const y = height(hole, spinner.x, spinner.z)
  useFrame(() => {
    if (bar.current) bar.current.rotation.y = -barAngle(spinner, session.time)
  })
  return (
    <group position={[spinner.x, y, spinner.z]}>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.32, 16]} />
        <meshStandardMaterial color={SOLID} roughness={0.3} />
      </mesh>
      <group ref={bar}>
        <mesh position={[0, BALL_RADIUS, 0]}>
          <boxGeometry args={[spinner.arm * 2, 0.1, BAR_RADIUS * 2]} />
          <meshBasicMaterial color={color(colours.edge).multiplyScalar(2.2)} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[spinner.arm - 0.012, spinner.arm + 0.012, 64]} />
        <meshBasicMaterial
          color={color(colours.edge)}
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

export function Furniture({ hole, session }: { hole: Hole; session: Session }) {
  return (
    <group>
      <Bumpers hole={hole} session={session} />
      <Pits hole={hole} />
      <Pads hole={hole} />
      {hole.spinners.map((spinner, index) => (
        <Windmill key={index} hole={hole} session={session} spinner={spinner} />
      ))}
    </group>
  )
}
