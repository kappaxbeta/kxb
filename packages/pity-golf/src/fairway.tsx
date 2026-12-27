'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import type * as THREE from 'three'
import { buildField } from './field-geometry'
import { floorMaterial, wallMaterial } from './field-materials'
import type { Hole } from './hole'
import { COLOURWAYS } from './palette'
import type { Session } from './session'

/** The cup is a hole in the floor shader: tell it where, and how wide pity has made it. */
function showCup(floor: THREE.ShaderMaterial, session: Session): void {
  floor.uniforms.uCup.value.set(session.cup.x, session.cup.z)
  floor.uniforms.uCupR.value = session.cup.r
}

/**
 * The current hole's floor and walls. Rebuilt when the hole changes - a few
 * tens of milliseconds, hidden under the "hole 4" card - and otherwise only
 * touched to tell the floor where the cup is and how wide it has grown.
 */
export function Fairway({ hole, session }: { hole: Hole; session: Session }) {
  const field = useMemo(() => buildField(hole), [hole])
  const materials = useMemo(() => {
    const colours = COLOURWAYS[hole.tint]
    return { floor: floorMaterial(colours), walls: wallMaterial(colours) }
  }, [hole])

  useEffect(
    () => () => {
      field.floor.dispose()
      field.walls.dispose()
      materials.floor.dispose()
      materials.walls.dispose()
    },
    [field, materials],
  )

  useFrame(() => showCup(materials.floor, session))

  return (
    <group>
      <mesh geometry={field.floor} material={materials.floor} />
      <mesh geometry={field.walls} material={materials.walls} renderOrder={2} />
    </group>
  )
}
