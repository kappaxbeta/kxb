'use client'

import { useFrame } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  BEAM_LENGTH,
  BEAM_LIFE,
  BEAM_WIDTH,
  CHEST,
  rainbowMaterial,
  wind,
} from '@/app/world/lounge/_canvas/beam-light'
import { type Clock, ended, envelope, tick, yawOf } from '@/app/world/lounge/_canvas/flare-clock'
import { Lightning } from '@/app/world/lounge/_canvas/lightning'
import { RainbowArc } from '@/app/world/lounge/_canvas/rainbow-arc'
import { drainFlares, type Flare } from '@/app/world/_stores/flare-store'

/**
 * What a written word throws into the room: a beam here, and the rainbow and the
 * lightning from their own files.
 *
 * All of them are light rather than matter. They are drawn additively with no depth
 * write, which is the difference between "a coloured object in the room" and
 * "the room is lit by this for a second" - and it is also why none of them
 * collides with, damages or blocks anything. A flare is a drawing; who it hurt
 * would be a different message with a different author (see `flare-store`).
 */

function Beam({ flare, onDone }: { flare: Flare; onDone: () => void }) {
  const material = useMemo(() => rainbowMaterial(0, 1), [])
  // Made once and mutated from the frame loop; nothing renders from it. See the
  // note on `InkState` in world/_ink for why this is a `useState` box.
  // Made once and wound from the frame loop; nothing renders from it.
  const [clock] = useState<Clock>(() => ({ t: 0, over: false }))

  useFrame((_, delta) => {
    const through = tick(clock, delta, BEAM_LIFE)
    // The colours crawl along the beam while it is up, which is what makes a
    // still shape look like something being poured rather than placed.
    wind(material, envelope(through) * 1.6, delta * 0.55)
    if (through < 1 || !ended(clock)) return
    onDone()
  })

  useEffect(() => () => material.dispose(), [material])

  const plane = (
    <mesh position={[0, 0, BEAM_LENGTH / 2]} rotation={[Math.PI / 2, 0, 0]} material={material}>
      <planeGeometry args={[BEAM_WIDTH, BEAM_LENGTH]} />
    </mesh>
  )

  return (
    <group
      position={[flare.from.x, flare.from.y + CHEST, flare.from.z]}
      rotation={[0, yawOf(flare.towards), 0]}
    >
      {/*
        Two planes crossed along the beam's own axis, which is the oldest trick
        there is for making a flat thing look like a shaft of light: from any
        angle you are looking at one of them close to face-on, so the beam never
        thins to a line as you walk round it.
      */}
      {plane}
      <group rotation={[0, 0, Math.PI / 2]}>{plane}</group>
    </group>
  )
}

interface Alive extends Flare {
  id: number
}

export function Flares() {
  const [alive, setAlive] = useState<Alive[]>([])
  const [ids] = useState(() => ({ next: 0 }))

  /*
    The queue is drained in the frame loop and turned into React state, which is
    a re-render - but only when something was actually cast, which is a handful
    of times a minute in a loud room. The alternative, drawing straight from the
    queue every frame, would mean this component owning every flare's clock and
    every flare's material by hand.
  */
  useFrame(() => {
    const fresh = drainFlares()
    if (fresh.length === 0) return
    setAlive((current) => [...current, ...fresh.map((flare) => ({ ...flare, id: ids.next++ }))])
  })

  const drop = useCallback((id: number) => {
    setAlive((current) => current.filter((flare) => flare.id !== id))
  }, [])

  return (
    <>
      {alive.map((flare) =>
        flare.kind === 'beam' ? (
          <Beam key={flare.id} flare={flare} onDone={() => drop(flare.id)} />
        ) : flare.kind === 'lightning' ? (
          <Lightning key={flare.id} flare={flare} onDone={() => drop(flare.id)} />
        ) : (
          <RainbowArc key={flare.id} flare={flare} onDone={() => drop(flare.id)} />
        ),
      )}
    </>
  )
}
