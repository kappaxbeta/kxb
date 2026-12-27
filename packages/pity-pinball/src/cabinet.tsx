'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Display } from './display'
import { holoMaterial, lightLineMaterial } from './holo'
import { HUE_GLSL, holoTime, HYPER } from './palette'
import type { Session } from './session'
import { at } from './space'
import { ARCH, FIELD, LANE } from './table'

/**
 * The machine around the table: chrome side rails, a lockdown bar and apron
 * at the front, the cabinet body as a hologram shell on four legs of light,
 * the plunger, and the backbox standing at the far end with its art and the
 * dot-matrix display.
 *
 * The metal is polished chrome with a violet cast, reflecting the room - it
 * only reads as metal because there is something for it to mirror, and the
 * hologram light around it is what it mostly shows back.
 */

const LEFT = FIELD.left - 0.45
const RIGHT = LANE.outer + 0.45
const BOTTOM = -1.8
const TOP = ARCH.y + ARCH.r + 0.6
const WIDTH = RIGHT - LEFT
const LENGTH = TOP - BOTTOM
const MIDDLE_X = (LEFT + RIGHT) / 2
const MIDDLE_Y = (TOP + BOTTOM) / 2
const DEPTH = 3.2
/** The apron: the plate over the drain, from the lockdown bar up to just under the flippers' reach. */
const APRON = { from: BOTTOM + 0.45, to: -0.35 }

function Chrome({ rough = 0.18 }: { rough?: number }) {
  return <meshStandardMaterial color={HYPER.chrome} metalness={1} roughness={rough} envMapIntensity={1.4} />
}

/** The backbox art: a hyperwave sunset with its own grid running toward you. */
const ART_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
${HUE_GLSL}
void main() {
  vec2 p = vUv;
  vec3 sky = mix(vec3(0.9, 0.12, 0.6), vec3(0.06, 0.01, 0.2), smoothstep(0.35, 1.0, p.y));
  vec2 s = (p - vec2(0.5, 0.5)) * vec2(2.4, 1.0);
  float d = length(s);
  float stripes = p.y < 0.5 ? step(0.45 + (0.5 - p.y) * 2.0, fract(p.y * 18.0 - uTime * 0.4)) : 1.0;
  float sun = (1.0 - smoothstep(0.38, 0.39, d)) * stripes * step(0.36, p.y);
  vec3 sunCol = mix(vec3(1.0, 0.2, 0.75), vec3(1.0, 0.92, 0.4), smoothstep(0.36, 0.88, p.y));
  vec3 col = sky + sunCol * sun * 1.6;
  if (p.y < 0.36) {
    float depth = 0.36 - p.y;
    float z = 0.08 / max(depth, 0.004);
    float gx = abs(fract((p.x - 0.5) * z * 6.0) - 0.5);
    float gz = abs(fract(z * 2.0 + uTime * 1.2) - 0.5);
    float grid = smoothstep(0.08, 0.0, min(gx, gz) / max(z * 0.2, 0.3));
    col = vec3(0.04, 0.0, 0.1) + hue(fract(p.x * 0.6 + uTime * 0.08)) * grid * 1.6;
  }
  gl_FragColor = vec4(col, 1.0);
}
`

function Backbox({ session, attract }: { session: Session; attract: boolean }) {
  const art = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: ART_FRAGMENT,
        uniforms: { uTime: holoTime },
        toneMapped: false,
      }),
    [],
  )
  const shell = useMemo(() => holoMaterial({ hue: 0.75, spread: 0.6, side: THREE.DoubleSide }), [])
  useEffect(
    () => () => {
      art.dispose()
      shell.dispose()
    },
    [art, shell],
  )
  const width = WIDTH + 0.4
  const height = 8.4
  return (
    <group position={at(MIDDLE_X, TOP + 0.6, 0)}>
      <group position={[0, height / 2 + 0.4, 0]}>
        <mesh material={shell}>
          <boxGeometry args={[width, height, 1.4]} />
        </mesh>
        <mesh position={[0, 1.3, 0.71]} material={art}>
          <planeGeometry args={[width - 0.9, height - 3.6]} />
        </mesh>
        <group position={[0, -(height / 2) + 1.65, 0.72]}>
          <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[width - 0.5, (width - 0.9) / 4 + 0.4]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
          <Display session={session} attract={attract} width={width - 0.9} />
        </group>
        {/* Chrome trim round the glass. */}
        {[height / 2, -height / 2].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <boxGeometry args={[width + 0.2, 0.22, 1.6]} />
            <Chrome />
          </mesh>
        ))}
        {[width / 2, -width / 2].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.22, height + 0.2, 1.6]} />
            <Chrome />
          </mesh>
        ))}
      </group>
      {/* The neck between the backbox and the cabinet. */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[width - 1, 0.6, 1.2]} />
        <Chrome rough={0.3} />
      </mesh>
    </group>
  )
}

function Body() {
  const { shell, lines, edges } = useMemo(() => {
    const box = new THREE.BoxGeometry(WIDTH, DEPTH, LENGTH)
    return {
      shell: holoMaterial({ hue: 0.7, spread: 0.7, opacity: 0.55, side: THREE.DoubleSide }),
      lines: lightLineMaterial(0.8, 0.8, 1.3),
      edges: new THREE.EdgesGeometry(box),
    }
  }, [])
  useEffect(
    () => () => {
      shell.dispose()
      lines.dispose()
      edges.dispose()
    },
    [shell, lines, edges],
  )
  const [x, , z] = at(MIDDLE_X, MIDDLE_Y)
  return (
    <group position={[x, -DEPTH / 2 - 0.02, z]}>
      <mesh material={shell}>
        <boxGeometry args={[WIDTH, DEPTH, LENGTH]} />
      </mesh>
      <lineSegments geometry={edges} material={lines} />
      {/* Legs of light down into the void. */}
      {[
        [LEFT + 0.4, BOTTOM + 0.5],
        [RIGHT - 0.4, BOTTOM + 0.5],
        [LEFT + 0.4, TOP - 0.5],
        [RIGHT - 0.4, TOP - 0.5],
      ].map(([lx, ly]) => (
        <mesh key={`${lx}:${ly}`} position={[lx - MIDDLE_X, -DEPTH / 2 - 4.5, -(ly - MIDDLE_Y)]}>
          <cylinderGeometry args={[0.22, 0.32, 9, 12, 1, true]} />
          <primitive object={shell} attach="material" />
        </mesh>
      ))}
    </group>
  )
}

function Plunger({ session }: { session: Session }) {
  const rod = useRef<THREE.Group>(null)
  useFrame(() => {
    const pull = session.world.plunger.charge * 0.7
    rod.current?.position.setZ(pull)
  })
  const x = (LANE.inner + LANE.outer) / 2
  return (
    <group ref={rod}>
      <mesh position={at(x, LANE.floor - 1.1, 0.27)} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 1.5, 16]} />
        <Chrome rough={0.1} />
      </mesh>
      <mesh position={at(x, BOTTOM - 0.55, 0.3)} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.26, 0.6, 24]} />
        <meshStandardMaterial color={HYPER.magenta} emissive={HYPER.magenta} emissiveIntensity={0.8} metalness={0.6} roughness={0.2} />
      </mesh>
    </group>
  )
}

export function Cabinet({ session, attract }: { session: Session; attract: boolean }) {
  const railLength = LENGTH
  return (
    <group>
      {/* Side rails. */}
      {[LEFT + 0.18, RIGHT - 0.18].map((x) => (
        <mesh key={x} position={at(x, MIDDLE_Y, 0.4)}>
          <boxGeometry args={[0.36, 0.8, railLength]} />
          <Chrome />
        </mesh>
      ))}
      {/* Head rail behind the arch. */}
      <mesh position={at(MIDDLE_X, TOP - 0.18, 0.4)}>
        <boxGeometry args={[WIDTH, 0.8, 0.36]} />
        <Chrome />
      </mesh>
      {/* Lockdown bar and apron at the front. */}
      <mesh position={at(MIDDLE_X, BOTTOM + 0.2, 0.5)}>
        <boxGeometry args={[WIDTH + 0.2, 0.5, 0.5]} />
        <Chrome rough={0.12} />
      </mesh>
      <mesh position={at(0, (APRON.from + APRON.to) / 2, 0.16)}>
        <boxGeometry args={[7.8, 0.3, APRON.to - APRON.from]} />
        <meshStandardMaterial color={HYPER.deep} metalness={0.7} roughness={0.35} emissive={HYPER.violet} emissiveIntensity={0.15} />
      </mesh>
      <Body />
      <Plunger session={session} />
      <Backbox session={session} attract={attract} />
    </group>
  )
}
