'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Ball } from './ball'
import { Bloom } from './bloom'
import { Bumpers } from './bumpers'
import { Cabinet } from './cabinet'
import { CameraRig } from './camera-rig'
import { resting, usePad } from '@kxb/gamepad'
import { padSheet } from './gamepad'
import { Controls } from './controls'
import { Cover } from './cover'
import { haunt, newGhost, type Ghost } from './demo'
import { Flippers } from './flippers'
import { GameOver } from './game-over'
import { Hud } from './hud'
import { Lamps } from './lamps'
import { FOG, holoTime, HYPER } from './palette'
import { Playfield } from './playfield'
import { drainCues, newSession, restart, tick, view, viewKey, type Session, type View } from './session'
import { Slings } from './slings'
import { createSounds, type Sounds } from './sound'
import { PinballStyles } from './styles'
import { Void } from './void'
import { Walls } from './walls'

/**
 * Pity pinball: a holographic hyperwave table floating in a neon void,
 * played on keys or by thumbs.
 *
 * This file is only assembly. The table is ./table, the physics ./physics
 * (with ./collide and ./flipper), the rules and the clock ./session, the
 * kindness ./pity, the attract-mode player ./demo. The pictures are
 * ./playfield, ./walls, ./bumpers, ./slings, ./flippers, ./lamps, ./ball,
 * ./cabinet (with the backbox's ./display), ./void and ./bloom; the hands
 * ./controls; the screens ./cover, ./hud and ./game-over.
 *
 * The game lives outside React in one mutable session the frame loop ticks;
 * React holds only a small view for the HUD, refreshed when its key changes.
 */

const BEST_KEY = 'pity-pinball:best'

/** The best score on this machine. Storage can be refused (a sandboxed frame), and then there is no best. */
function readBest(): number {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0
  } catch {
    return 0
  }
}

function writeBest(score: number): void {
  try {
    window.localStorage.setItem(BEST_KEY, String(score))
  } catch {
    // A best score that is not kept is not worth an error.
  }
}

const noChange = () => () => {}
const coarse = () => window.matchMedia('(pointer: coarse)').matches

/** Whether the main pointer is a finger, so the HUD can say "hold" rather than "space". */
function useTouch(): boolean {
  return useSyncExternalStore(noChange, coarse, () => false)
}

function setEnvironment(scene: THREE.Scene, texture: THREE.Texture | null): void {
  scene.environment = texture
}

/** The room the chrome ball and the rails reflect: three's own studio, prefiltered once. */
function Environment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl)
    const room = generator.fromScene(new RoomEnvironment(), 0.04).texture
    setEnvironment(scene, room)
    return () => {
      setEnvironment(scene, null)
      room.dispose()
      generator.dispose()
    }
  }, [gl, scene])
  return null
}

/** Everything that runs once a frame and draws nothing: clock, ghost, rules, noise. */
function Driver({
  session,
  ghost,
  cover,
  sounds,
  onChange,
}: {
  session: Session
  ghost: Ghost
  cover: boolean
  sounds: React.RefObject<Sounds | null>
  onChange: (key: string) => void
}) {
  useFrame((state, delta) => {
    holoTime.value = state.clock.elapsedTime
    const dt = resting() ? 0 : Math.min(delta, 0.1)
    if (cover) haunt(session, ghost, dt)
    tick(session, dt)
    const cues = drainCues(session)
    if (!cover && sounds.current) for (const cue of cues) sounds.current.cue(cue)
    onChange(viewKey(session))
  })
  return null
}

export function PityPinball() {
  const [session] = useState(newSession)
  const [ghost] = useState(newGhost)
  const [snapshot, setSnapshot] = useState<View>(() => view(session))
  const [cover, setCover] = useState(true)
  const [muted, setMuted] = useState(false)
  const stored = useSyncExternalStore(noChange, readBest, () => 0)
  const [beaten, setBeaten] = useState(0)
  const best = Math.max(stored, beaten)
  const touch = useTouch()
  const sounds = useRef<Sounds | null>(null)
  const lastKey = useRef('')
  /** Whether a person is playing, rather than the ghost behind the cover - only theirs is a best. */
  const playing = useRef(false)

  const refresh = useCallback(
    (key: string) => {
      if (key === lastKey.current) return
      lastKey.current = key
      const next = view(session)
      setSnapshot(next)
      if (playing.current && next.phase === 'over') {
        playing.current = false
        if (next.score > readBest()) writeBest(next.score)
        setBeaten((was) => Math.max(was, next.score))
      }
    },
    [session],
  )

  /** Audio may only start from a gesture, so the first one starts it. */
  const wake = useCallback(() => {
    sounds.current ??= createSounds()
  }, [])
  useEffect(() => () => sounds.current?.close(), [])

  const begin = useCallback(() => {
    restart(session)
    playing.current = true
    lastKey.current = ''
    refresh(viewKey(session))
  }, [session, refresh])

  const play = useCallback(() => {
    wake()
    begin()
  }, [begin, wake])

  const mute = useCallback(() => {
    wake()
    setMuted((was) => {
      sounds.current?.setMuted(!was)
      return !was
    })
  }, [wake])

  const over = !cover && snapshot.phase === 'over'
  const [pad] = useState(padSheet)
  usePad(pad, !cover && !over)

  return (
    <div className="relative h-full w-full touch-none select-none overflow-hidden" style={{ background: HYPER.ink }}>
      <PinballStyles />
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 30, 20], fov: 42, near: 0.1, far: 600 }}
        gl={{ antialias: false }}
      >
        <color attach="background" args={[FOG.color]} />
        <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />
        <Environment />
        <ambientLight intensity={0.25} />
        <hemisphereLight args={[HYPER.magenta, HYPER.ink, 0.6]} />
        <directionalLight position={[4, 14, 6]} intensity={1.1} />
        <pointLight position={[0, 5, -11]} intensity={30} distance={22} color={HYPER.cyan} />

        <Void />
        <Playfield session={session} />
        <Walls />
        <Bumpers session={session} />
        <Slings session={session} />
        <Lamps session={session} />
        <Flippers session={session} />
        <Ball session={session} />
        <Cabinet session={session} attract={cover} />

        <Driver session={session} ghost={ghost} cover={cover} sounds={sounds} onChange={refresh} />
        <CameraRig session={session} cover={cover} />
        <Bloom />
      </Canvas>

      <Controls session={session} enabled={!cover && !over} onGesture={wake} />
      {cover ? (
        <Cover best={best} onPlay={play} onGone={() => setCover(false)} />
      ) : (
        <Hud view={snapshot} muted={muted} touch={touch} onMute={mute} />
      )}
      {over && <GameOver view={snapshot} best={best} onAgain={begin} />}
    </div>
  )
}
