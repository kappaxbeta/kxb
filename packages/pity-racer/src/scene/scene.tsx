'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import type * as THREE from 'three'
import { tick } from '../net'
import type { Cue } from '../race'
import { aimCamera, feel, newRig, watched, type Rig } from './camera'
import { makeCars } from './cars'
import { makeFurniture } from './furniture'
import { makeGates } from './gates'
import { makeGround } from './ground'
import { Lens } from './lens'
import { time } from './palette'
import { makeRoad } from './road'
import { makeScenery } from './scenery'
import { makeShots } from './shots'
import { makeSky } from './sky'
import { makeSparks } from './sparks'
import { shown, type Piece, type Stage } from './stage'
import { makeTrails } from './trails'

/**
 * Everything inside the canvas, and the one place the game's clock is wound.
 *
 * Each frame, before anything draws: the hands say what they want (`before`),
 * the race takes its step, the camera feels it and moves. Then every picture
 * looks at the same finished instant. All of them belong to a course, so a
 * different course is simply all of them made again.
 */

// A fixed list in a fixed order, so a place in it is as good a key as any and survives minifying.
const PICTURES = [makeSky, makeGround, makeScenery, makeRoad, makeGates, makeFurniture, makeCars, makeTrails, makeShots, makeSparks]

function Shown({ make, stage }: { make: () => Piece; stage: Stage }) {
  const [piece] = useState(make)
  useFrame(({ camera }, dt) => piece.update?.(stage, watched(stage), Math.min(dt, 0.05), camera as THREE.PerspectiveCamera))
  useEffect(() => () => piece.dispose(), [piece])
  return <primitive object={piece.object} />
}

type Before = (stage: Stage, dt: number) => void
type After = (cues: readonly Cue[]) => void

function advance(stage: Stage, rig: Rig, camera: THREE.PerspectiveCamera, seconds: number, before?: Before, after?: After): void {
  const dt = Math.min(seconds, 0.05)
  const { session, demo } = stage
  if (!session.paused) time.value += dt
  before?.(stage, dt)
  const real = tick(session, seconds)
  const watching = shown(stage)
  // The demo only goes round while somebody is looking at it.
  stage.cues = watching === session ? real : demo ? tick(demo, seconds) : []
  feel(stage, dt)
  aimCamera(stage, watched(stage), rig, camera, dt)
  after?.(real)
}

export function Scene({ stage, before, after }: { stage: Stage; before?: Before; after?: After }) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera
  const [rig] = useState(newRig)
  const [course, setCourse] = useState(() => watched(stage).course)

  useFrame((_, seconds) => {
    advance(stage, rig, camera, seconds, before, after)
    const now = watched(stage).course
    if (now !== course) setCourse(now)
  }, -1)

  return (
    <>
      <group key={course.seed}>
        {PICTURES.map((make, index) => (
          <Shown key={index} make={() => make(course)} stage={stage} />
        ))}
      </group>
      <Lens stage={stage} />
    </>
  )
}
