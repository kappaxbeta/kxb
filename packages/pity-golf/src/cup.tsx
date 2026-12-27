'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CUP_RADIUS, type Hole } from './hole'
import { COLOURWAYS, color, neonTime, SOLID } from './palette'
import type { Session } from './session'
import { height } from './terrain'

/**
 * The cup, its flag, and the fireworks when you find it.
 *
 * The hole in the floor is the floor shader's doing (it discards a disc of
 * the cup's current radius); this draws what you see down it - a dark throat
 * and a glowing bottom - scaled to that same radius, so when the hole takes
 * pity and widens, all of it widens together. During a gimme the whole group
 * slides across the carpet to the ball.
 *
 * The flag wears the hole's number, painted once into a canvas.
 */

const FLAG_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += sin(p.x * 9.0 - uTime * 5.0) * 0.035 * uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`
const FLAG_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    vec4 ink = texture2D(uMap, vUv);
    vec3 col = mix(uColor * 1.2, vec3(1.3), ink.r);
    gl_FragColor = vec4(col, 1.0);
  }
`

function flagTexture(number: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 96
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = '#000'
  context.fillRect(0, 0, 128, 96)
  context.fillStyle = '#fff'
  context.font = 'bold 72px ui-monospace, monospace'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(String(number), 58, 52)
  return new THREE.CanvasTexture(canvas)
}

const SPARKS = 90

function Fireworks({ session, colours }: { session: Session; colours: (typeof COLOURWAYS)[number] }) {
  const points = useRef<THREE.Points>(null)
  const { geometry, velocities } = useMemo(() => {
    const made = new THREE.BufferGeometry()
    made.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SPARKS * 3), 3))
    const tints = [color(colours.edge), color(colours.contour), color(colours.warm), new THREE.Color(1, 1, 1)]
    const rgb = new Float32Array(SPARKS * 3)
    const speeds = new Float32Array(SPARKS * 3)
    for (let k = 0; k < SPARKS; k += 1) {
      const tint = tints[k % tints.length]
      rgb.set([tint.r * 3, tint.g * 3, tint.b * 3], k * 3)
      const angle = (k / SPARKS) * Math.PI * 2 * 7.13
      const out = 0.4 + ((k * 0.618) % 1) * 1.3
      speeds.set([Math.cos(angle) * out, 2.2 + ((k * 0.377) % 1) * 2.4, Math.sin(angle) * out], k * 3)
    }
    made.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
    return { geometry: made, velocities: speeds }
  }, [colours])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(() => {
    const mesh = points.current
    if (!mesh) return
    const t = session.phaseTime
    mesh.visible = session.phase === 'sunk' && t < 2.2
    if (!mesh.visible) return
    const position = geometry.getAttribute('position') as THREE.BufferAttribute
    for (let k = 0; k < SPARKS; k += 1) {
      position.setXYZ(k, velocities[k * 3] * t, velocities[k * 3 + 1] * t - 3.2 * t * t, velocities[k * 3 + 2] * t)
    }
    position.needsUpdate = true
  })

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial size={0.06} vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  )
}

export function Cup({ hole, session }: { hole: Hole; session: Session }) {
  const group = useRef<THREE.Group>(null)
  const throat = useRef<THREE.Group>(null)
  const flag = useRef<THREE.Group>(null)
  const colours = COLOURWAYS[hole.tint]

  const flagMaterial = useMemo(() => {
    const map = flagTexture(hole.number)
    return new THREE.ShaderMaterial({
      vertexShader: FLAG_VERTEX,
      fragmentShader: FLAG_FRAGMENT,
      uniforms: {
        uTime: neonTime,
        uMap: { value: map },
        uColor: { value: color(colours.edge) },
      },
      side: THREE.DoubleSide,
    })
  }, [hole, colours])
  useEffect(
    () => () => {
      ;(flagMaterial.uniforms.uMap.value as THREE.Texture | null)?.dispose()
      flagMaterial.dispose()
    },
    [flagMaterial],
  )

  useFrame(() => {
    const at = session.cupAt
    group.current?.position.set(at.x, height(hole, at.x, at.z), at.z)
    const grow = session.cup.r / CUP_RADIUS
    throat.current?.scale.set(grow, 1, grow)
    if (flag.current) {
      // Celebrating: the flag lifts out of the cup and spins.
      const sunk = session.phase === 'sunk' ? Math.min(1, session.phaseTime * 1.5) : 0
      flag.current.position.y = sunk * 0.5
      flag.current.rotation.y = sunk * session.phaseTime * 4
    }
  })

  return (
    <group ref={group}>
      <group ref={throat}>
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[CUP_RADIUS, CUP_RADIUS, 0.24, 40, 1, true]} />
          <meshBasicMaterial color={SOLID} side={THREE.BackSide} />
        </mesh>
        <mesh position={[0, -0.235, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[CUP_RADIUS, 40]} />
          <meshBasicMaterial color={color(colours.edge).multiplyScalar(1.6)} />
        </mesh>
      </group>
      <group ref={flag}>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 1.3, 8]} />
          <meshBasicMaterial color={new THREE.Color(1.3, 1.3, 1.4)} />
        </mesh>
        <mesh position={[0.23, 1.08, 0]} material={flagMaterial}>
          <planeGeometry args={[0.44, 0.32, 12, 2]} />
        </mesh>
      </group>
      <Fireworks session={session} colours={colours} />
    </group>
  )
}
