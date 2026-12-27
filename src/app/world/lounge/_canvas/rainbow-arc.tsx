'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { BOW_LIFE, BOW_RING, makeMaterials, makeSparks, place, sweep } from '@/app/world/lounge/_canvas/bow-light'
import { type Clock, ended, tick } from '@/app/world/lounge/_canvas/flare-clock'
import type { Flare } from '@/app/world/_stores/flare-store'

/**
 * A rainbow over the room: seven bands, a fainter second bow with its colours
 * the other way round, and glitter coming off the pair of them.
 *
 * It draws itself from one foot to the other, stands, and goes out the same way.
 *
 * It stands in front of whoever is *looking*, as a real one does, and not in front
 * of whoever wrote it: hung from the caster, anybody a few steps further on was
 * underneath it and saw nothing.
 */

export function RainbowArc({ flare, onDone }: { flare: Flare; onDone: () => void }) {
  const [made] = useState(makeMaterials)
  const [sparks] = useState(makeSparks)
  const [clock] = useState<Clock>(() => ({ t: 0, over: false }))
  const camera = useThree((state) => state.camera)
  // Once, where the camera was when it arrived: it is a thing in the room after
  // that, and turning your head does not bring it along.
  const [stand] = useState(() => place(camera, flare))

  useFrame((_, delta) => {
    const through = tick(clock, delta, BOW_LIFE)
    sweep(made.uniforms, through * BOW_LIFE)
    if (through >= 1 && ended(clock)) onDone()
  })

  useEffect(
    () => () => {
      made.arc.dispose()
      made.spark.dispose()
      sparks.dispose()
    },
    [made, sparks],
  )

  return (
    <group position={stand.position} rotation={[0, stand.yaw, 0]}>
      <mesh material={made.arc}>
        <ringGeometry args={[...BOW_RING]} />
      </mesh>
      {/* The sparks are placed by the shader, so there is no box to cull by. */}
      <points geometry={sparks} material={made.spark} frustumCulled={false} />
    </group>
  )
}
