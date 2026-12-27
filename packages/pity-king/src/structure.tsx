'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { color, HOLO, neonTime, TINTS } from './palette'
import { BEAM, HALF, type Girder, type Tower } from './tower'

/**
 * The tower itself: girders, ladders, and the portal at the foot.
 *
 * A girder is a box drawn by one shader as a hologram of steel - a dark,
 * half-clear body, every edge of the box lit, a zig-zag truss through its
 * faces, and a slow bright sweep travelling along it like a projector
 * refreshing. Seen flat (the 2D camera) it reads as an arcade girder; seen in
 * 3D it has depth and you can see along it.
 *
 * Ladders are one instanced mesh of thin boxes, rails and rungs, in the
 * tower's ladder colour. Rebuilt when the tower changes and never otherwise.
 */

/** How deep the girders are, front to back. */
export const DEPTH = 1.3

const BEAM_VERTEX = /* glsl */ `
  varying vec3 vLocal;
  varying vec3 vWorld;
  void main() {
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const BEAM_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSize;
  uniform vec3 uEdge;
  uniform vec3 uTruss;
  uniform vec3 uFill;
  varying vec3 vLocal;
  varying vec3 vWorld;
  void main() {
    vec3 d = uSize * 0.5 - abs(vLocal);
    float middle = d.x + d.y + d.z - min(min(d.x, d.y), d.z) - max(max(d.x, d.y), d.z);
    float edge = 1.0 - smoothstep(0.0, 0.045, middle);

    // A zig-zag truss through the front and back faces.
    float front = step(d.z, 0.01);
    float along = vLocal.x / uSize.y;
    float zig = abs(fract(along * 0.5) * 2.0 - 1.0);
    float up = vLocal.y / uSize.y + 0.5;
    float truss = front * (1.0 - smoothstep(0.04, 0.12, abs(zig - up)));

    // Cross stripes on the top, where you walk.
    float top = step(d.y, 0.01) * step(0.0, vLocal.y);
    float stripes = top * (1.0 - smoothstep(0.02, 0.06, abs(fract(vLocal.x * 1.25) - 0.5)));

    float sweep = exp(-pow((fract(vWorld.x * 0.04 - uTime * 0.25) - 0.5) * 9.0, 2.0));
    float scan = 0.8 + 0.2 * step(0.5, fract(vWorld.y * 12.0 - uTime * 2.0));

    vec3 col = uFill * scan;
    col += uEdge * edge * (1.6 + sweep * 1.2);
    col += uTruss * truss * (1.1 + sweep);
    col += uEdge * stripes * 0.5;
    float alpha = max(0.55, max(edge, truss));
    gl_FragColor = vec4(col, alpha);
  }
`

function beamMaterial(tint: number, length: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: BEAM_VERTEX,
    fragmentShader: BEAM_FRAGMENT,
    uniforms: {
      uTime: neonTime,
      uSize: { value: new THREE.Vector3(length, BEAM, DEPTH) },
      uEdge: { value: color(TINTS[tint].beam) },
      uTruss: { value: color(TINTS[tint].truss) },
      uFill: { value: color(HOLO.indigo, 0.9) },
    },
    transparent: true,
  })
}

function Beam({ girder, tint }: { girder: Girder; tint: number }) {
  const dx = girder.x1 - girder.x0
  const dy = girder.y1 - girder.y0
  const length = Math.hypot(dx, dy)
  const angle = Math.atan2(dy, dx)
  const material = useMemo(() => beamMaterial(tint, length), [tint, length])
  useEffect(() => () => material.dispose(), [material])
  // The walking line is the top face: the box hangs below it.
  const cx = (girder.x0 + girder.x1) / 2 + Math.sin(angle) * (BEAM / 2)
  const cy = (girder.y0 + girder.y1) / 2 - Math.cos(angle) * (BEAM / 2)
  return (
    <mesh material={material} position={[cx, cy, 0]} rotation={[0, 0, angle]}>
      <boxGeometry args={[length, BEAM, DEPTH]} />
    </mesh>
  )
}

const RUNG = 0.42
const RAIL = 0.3

function Ladders({ tower }: { tower: Tower }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const parts = useMemo(() => {
    const boxes: { x: number; y: number; w: number; h: number }[] = []
    for (const ladder of tower.ladders) {
      const height = ladder.top - ladder.bottom
      for (const side of [-1, 1]) {
        boxes.push({ x: ladder.x + side * RAIL, y: ladder.bottom + height / 2, w: 0.06, h: height })
      }
      for (let y = ladder.bottom + RUNG * 0.6; y < ladder.top - 0.1; y += RUNG) {
        boxes.push({ x: ladder.x, y, w: RAIL * 2, h: 0.05 })
      }
    }
    return boxes
  }, [tower])

  useEffect(() => {
    const target = mesh.current
    if (!target) return
    const matrix = new THREE.Matrix4()
    parts.forEach((part, index) => {
      matrix.makeScale(part.w, part.h, 0.06)
      matrix.setPosition(part.x, part.y, -0.15)
      target.setMatrixAt(index, matrix)
    })
    target.instanceMatrix.needsUpdate = true
  }, [parts])

  return (
    <instancedMesh key={parts.length} ref={mesh} args={[undefined, undefined, parts.length]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={color(TINTS[tower.tint].ladder, 1.35)} />
    </instancedMesh>
  )
}

/** Where the floor's rings go: a ring of light standing at the left wall, swirling. */
function Portal() {
  const swirl = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (swirl.current) swirl.current.rotation.z -= delta * 3
  })
  return (
    <group position={[-HALF + 0.15, 0.75, 0]}>
      <mesh>
        <torusGeometry args={[0.72, 0.07, 8, 40]} />
        <meshBasicMaterial color={color(HOLO.cyan, 2.4)} />
      </mesh>
      <mesh ref={swirl}>
        <circleGeometry args={[0.66, 6]} />
        <meshBasicMaterial color={color(HOLO.violet, 0.9)} wireframe />
      </mesh>
    </group>
  )
}

export function Structure({ tower }: { tower: Tower }) {
  return (
    <group>
      {tower.girders.map((girder) => (
        <Beam key={girder.index} girder={girder} tint={tower.tint} />
      ))}
      <Ladders tower={tower} />
      <Portal />
    </group>
  )
}
