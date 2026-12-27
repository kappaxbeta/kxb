'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PIN_HEIGHT } from './lane'
import type { Pin } from './physics'
import { SWEEP, type Session } from './session'

/**
 * The ten pins, drawn from the simulation.
 *
 * Lathed from a real pin's profile, in pearl white with a rainbow band round
 * the neck where a real one has its two red stripes. Each pin is drawn from
 * its base point, tilted about the axis across the direction it is falling -
 * so the drawing and the physics agree on where it pivots, which is what makes
 * a pin rocking on its base look like it is deciding.
 *
 * Pins that fall are swept with a little ceremony: during the sweep they sink
 * through the deck, and pins that arrive in a fresh rack grow up out of it -
 * holograms, being projected back in.
 */

/** The pin's outline, radius against height, in metres. */
const PROFILE: [number, number][] = [
  [0, 0],
  [0.026, 0],
  [0.034, 0.02],
  [0.047, 0.06],
  [0.058, 0.1],
  [0.0605, 0.114],
  [0.058, 0.14],
  [0.049, 0.18],
  [0.034, 0.22],
  [0.0225, 0.25],
  [0.0205, 0.272],
  [0.024, 0.3],
  [0.03, 0.332],
  [0.0315, 0.352],
  [0.028, 0.37],
  [0.016, 0.379],
  [0, PIN_HEIGHT],
]

function createPinGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.LatheGeometry(
    PROFILE.map(([radius, height]) => new THREE.Vector2(radius, height)),
    32,
  )
  // Colour by height: white, with a rainbow collar at the neck.
  const position = geometry.getAttribute('position')
  const colours = new Float32Array(position.count * 3)
  const colour = new THREE.Color()
  for (let index = 0; index < position.count; index += 1) {
    const y = position.getY(index)
    const x = position.getX(index)
    const z = position.getZ(index)
    const collar = y > 0.232 && y < 0.29
    if (collar) colour.setHSL((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1, 1, 0.55, THREE.SRGBColorSpace)
    else colour.set('#f4f0ff')
    colours.set([colour.r, colour.g, colour.b], index * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return geometry
}

const UP = new THREE.Vector3(0, 1, 0)
const AXIS = new THREE.Vector3()

/** Where a pin is drawn this frame. Plain function, so the frame loop can write to meshes. */
function place(mesh: THREE.Object3D, pin: Pin | undefined, sweep: number, arrived: number): void {
  if (!pin) {
    mesh.visible = false
    return
  }
  mesh.visible = true
  const lift = Math.sin(pin.tilt) * 0.05
  AXIS.set(Math.sin(pin.heading), 0, -Math.cos(pin.heading))
  mesh.quaternion.setFromAxisAngle(AXIS, pin.tilt)
  if (pin.tilt === 0) mesh.quaternion.setFromAxisAngle(UP, 0)

  let y = pin.y + lift
  let scale = Math.min(1, arrived * 3)
  const fallen = pin.state !== 'up' || pin.tilt > 0.19
  if (sweep >= 0) {
    if (fallen) {
      // Sinking through the deck, and fading as it goes.
      y -= sweep * 0.5
      scale *= Math.max(0, 1 - sweep * 1.4)
    } else {
      // The pinsetter lifts the survivors and sets them back down.
      y += Math.sin(Math.min(1, sweep) * Math.PI) * 0.22
    }
  }
  mesh.position.set(pin.x, y, pin.z)
  mesh.scale.setScalar(Math.max(0.0001, scale))
}

export function Pins({ session }: { session: Session }) {
  const geometry = useMemo(() => createPinGeometry(), [])
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.18,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        iridescence: 0.6,
        iridescenceIOR: 1.5,
        emissive: new THREE.Color('#2a1a55'),
        emissiveIntensity: 0.6,
      }),
    [],
  )
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  const group = useRef<THREE.Group>(null)
  /** When each spot last came back, for the materialise. Renderer state, kept in a ref read only in the loop. */
  const since = useRef<number[]>(Array(10).fill(10))

  useFrame((_, delta) => {
    const meshes = group.current?.children
    if (!meshes) return
    const { world, game, sweepFor } = session
    const sweep = game.phase === 'sweep' ? sweepFor / SWEEP : -1
    const ages = since.current
    for (let spot = 0; spot < 10; spot += 1) {
      const pin = world.pins.find((candidate) => candidate.spot === spot)
      const mesh = meshes[spot]
      if (!pin) ages[spot] = 0
      else ages[spot] += delta
      place(mesh, pin, sweep, ages[spot])
    }
  })

  return (
    <group ref={group}>
      {Array.from({ length: 10 }, (_, spot) => (
        <mesh key={spot} geometry={geometry} material={material} castShadow={false} />
      ))}
    </group>
  )
}
