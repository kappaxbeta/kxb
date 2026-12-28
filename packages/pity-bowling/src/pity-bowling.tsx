'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Ball } from './ball'
import { CameraRig } from './camera-rig'
import { Cover, PityStyles } from './cover'
import { usePad } from '@kxb/gamepad'
import { padSheet } from './gamepad'
import { FlickInput } from './flick-input'
import type { Game } from './game'
import { holoTime } from './holo-material'
import { HoloWorld } from './holo-world'
import { Hud } from './hud'
import { BALL_RADIUS, HEAD_PIN_Z } from './lane'
import { Pins } from './pins'
import { RainbowLane } from './rainbow-lane'
import { Scoreboard } from './scoreboard'
import { aim, bowl, newSession, restart, tick, type Session } from './session'
import { createSounds, type Sounds } from './sound'

/**
 * Pity bowling: ten-pin on a rainbow lane in a holographic void, playable by
 * flick on a phone, by mouse or keys on a laptop, and by arm in a headset.
 *
 * This file is only assembly. Also mounted as a framed XP - see
 * `src/app/xp/_runtime/games/pity-bowling.tsx` in the app.
 *
 * The rest of the folder: the lane's sizes are ./lane, the physics
 * ./physics, the rules ./score and ./game, the clock that joins them
 * ./session; the pictures are ./rainbow-lane, ./holo-world, ./pins, ./ball and
 * ./scoreboard; the hands are ./flick-input and ./vr.
 *
 * VR is loaded on demand and never on the server - `@react-three/xr` is a
 * couple of hundred kilobytes nobody without a headset should pay for, and it
 * reaches for `navigator` the moment it is asked anything. `React.lazy` rather
 * than `next/dynamic` because this is a package and does not know which
 * framework it is in; the browser-only half is `useInBrowser` below.
 */

const VrLayer = lazy(() => import('./vr').then((module) => ({ default: module.VrLayer })))
const EnterVr = lazy(() => import('./vr').then((module) => ({ default: module.EnterVr })))

const noChange = () => () => {}
/** True in a browser, false while rendering on a server - without an effect and a second render to find out. */
function useInBrowser(): boolean {
  return useSyncExternalStore(
    noChange,
    () => true,
    () => false,
  )
}

/** The cover's demo ball: measured to go into the pocket and strike. See physics.test.ts. */
const DEMO = { x: 0.2875, y: BALL_RADIUS, z: 0.3, vx: 0, vy: 0, vz: -8.5, spin: -0.35 }

/** The clock, the demo bowler and the noise: everything that runs once a frame and draws nothing. */
function advance(
  session: Session,
  delta: number,
  seconds: number,
  cover: boolean,
  wait: { value: number },
  sounds: Sounds | null,
): Game | null {
  holoTime.value = seconds

  // On the cover, the lane bowls itself: a beat after each reset, into the pocket.
  if (cover && session.game.phase === 'ready') {
    wait.value += delta
    if (wait.value > 1.4) {
      wait.value = 0
      aim(session, DEMO.x)
      return bowl(session, DEMO)
    }
  }

  const changed = tick(session, Math.min(delta, 0.1))

  if (sounds) {
    for (const hit of session.world.hits) sounds.hit(hit.strength, hit.ball)
    const ball = session.world.ball
    const rolling = ball.live && ball.y < BALL_RADIUS + 0.01
    sounds.roll(rolling ? Math.hypot(ball.vx, ball.vz) : 0, ball.gutter)
  }
  return changed
}

function Driver({
  session,
  cover,
  sounds,
  onGame,
}: {
  session: Session
  cover: boolean
  sounds: React.RefObject<Sounds | null>
  onGame: (game: Game) => void
}) {
  const [wait] = useState(() => ({ value: 0 }))
  useFrame((state, delta) => {
    const changed = advance(session, delta, state.clock.elapsedTime, cover, wait, sounds.current)
    if (changed) onGame(changed)
  })
  return null
}

/** Reflections for the ball and the pins' clear coat, built locally - no HDR download. */
function Reflections() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl)
    const target = generator.fromScene(new RoomEnvironment(), 0.04)
    setEnvironment(scene, target.texture)
    return () => {
      setEnvironment(scene, null)
      target.dispose()
      generator.dispose()
    }
  }, [gl, scene])
  return null
}

function setEnvironment(scene: THREE.Scene, texture: THREE.Texture | null): void {
  scene.environment = texture
}

export function PityBowling() {
  const [session] = useState(() => newSession())
  const [game, setGame] = useState<Game>(session.game)
  const [cover, setCover] = useState(true)
  const [spin, setSpin] = useState(0)
  const [pad] = useState(padSheet)
  usePad(pad, !cover && game.phase !== 'over')
  const sounds = useRef<Sounds | null>(null)

  /** Audio may only start from a gesture, so the first one starts it. */
  const wake = useCallback(() => {
    sounds.current ??= createSounds()
  }, [])
  useEffect(() => () => sounds.current?.close(), [])

  const play = useCallback(() => {
    wake()
    setGame(restart(session))
    setCover(false)
  }, [session, wake])

  const again = useCallback(() => setGame(restart(session)), [session])

  /** Putting the headset on from the cover is pressing play. */
  const wear = useCallback(() => {
    if (cover) play()
  }, [cover, play])

  const inBrowser = useInBrowser()
  const vrButton = inBrowser ? (
    <Suspense fallback={null}>
      <EnterVr />
    </Suspense>
  ) : null

  return (
    <div className="relative h-full w-full touch-none select-none overflow-hidden bg-[#05020e]">
      <PityStyles />
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.5, 3.1], fov: 50, near: 0.05, far: 200 }}
        gl={{ antialias: true }}
        onCreated={({ camera }) => camera.lookAt(0, 0, HEAD_PIN_Z)}
      >
        <color attach="background" args={['#05020e']} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[2, 6, 3]} intensity={1.6} />
        <pointLight position={[-1.2, 1.4, HEAD_PIN_Z + 1]} color="#ff4fd8" intensity={6} distance={6} />
        <pointLight position={[1.2, 1.4, HEAD_PIN_Z + 1]} color="#4fd8ff" intensity={6} distance={6} />
        <Reflections />

        <HoloWorld />
        <RainbowLane session={session} />
        <Pins session={session} />
        <Ball session={session} />
        <Scoreboard game={game} />

        <Driver session={session} cover={cover} sounds={sounds} onGame={setGame} />
        <CameraRig session={session} cover={cover} />
        <FlickInput session={session} enabled={!cover} onGame={setGame} onSpin={setSpin} onGesture={wake} />
        <Suspense fallback={null}>
          <VrLayer session={session} onGame={setGame} onRestart={again} onGesture={wake} onWear={wear} />
        </Suspense>
      </Canvas>

      {cover ? (
        <Cover onPlay={play} vrButton={vrButton} />
      ) : (
        <Hud game={game} spin={spin} onRestart={again} vrButton={vrButton} />
      )}
    </div>
  )
}
