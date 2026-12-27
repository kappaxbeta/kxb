'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AimGuide } from './aim-guide'
import { Ball } from './ball'
import { Bloom } from './bloom'
import { CameraRig } from './camera-rig'
import { Cover } from './cover'
import { Cup } from './cup'
import { demoPutt } from './demo'
import { Fairway } from './fairway'
import { Furniture } from './furniture'
import { Horizon } from './horizon'
import { Hud } from './hud'
import { FOG, neonTime, SKY } from './palette'
import { usePad } from '@kxb/gamepad'
import { padSheet } from './gamepad'
import { PuttInput } from './putt-input'
import { courseCode, freshSeed } from './random'
import { Scorecard } from './scorecard'
import {
  drainCues,
  newSession,
  restart,
  tick,
  toggleOverview,
  view,
  type Session,
  type View,
} from './session'
import { Sky } from './sky'
import { createSounds, type Sounds } from './sound'
import { GolfStyles } from './styles'

/**
 * Pity golf: nine generated mini-golf holes floating in a vaporwave sunset,
 * played by slingshot on a phone or a laptop.
 *
 * This file is only assembly. The course is grown in ./generate from a seed
 * (./random), shaped by ./shape and ./terrain, rolled on by ./physics, scored
 * and pitied by ./pity, and clocked by ./session. The pictures are ./fairway,
 * ./furniture, ./cup, ./ball, ./aim-guide, ./sky, ./horizon and ./bloom; the
 * hands are ./putt-input; the screens ./cover, ./hud and ./scorecard.
 *
 * The round lives outside React in one mutable session; React holds the
 * course (so a new seed re-renders the holes) and a small view for the HUD.
 */

/** Everything that runs once a frame and draws nothing: clock, demo golfer, physics, noise. */
function advance(session: Session, seconds: number, delta: number, cover: boolean, noise: Sounds | null): boolean {
  neonTime.value = seconds
  if (cover) {
    if (session.phase === 'aim' && session.phaseTime > 1.3) demoPutt(session)
    if (session.phase === 'done' && session.phaseTime > 1) restart(session, session.seed)
  }
  const changed = tick(session, Math.min(delta, 0.1))
  const cues = drainCues(session)
  if (noise) {
    noise.hits(session.hits)
    for (const cue of cues) noise.cue(cue)
  }
  return changed
}

function Driver({
  session,
  cover,
  sounds,
  onChange,
}: {
  session: Session
  cover: boolean
  sounds: React.RefObject<Sounds | null>
  onChange: () => void
}) {
  useFrame((state, delta) => {
    if (advance(session, state.clock.elapsedTime, delta, cover, sounds.current)) onChange()
  })
  return null
}

/** Keep the course in the address bar, so a reload or a shared link is the same nine holes. */
function remember(seed: number): void {
  const url = new URL(window.location.href)
  url.searchParams.set('course', courseCode(seed))
  window.history.replaceState(null, '', url)
}

export function PityGolf({
  seed,
  ownsAddress = true,
}: {
  seed: number
  /**
   * Whether the course code may be written into the address bar. True on its
   * own page; false inside an XP room, whose URL belongs to the room.
   */
  ownsAddress?: boolean
}) {
  const [session] = useState(() => newSession(seed))
  const [round, setRound] = useState(() => ({ seed, course: session.course }))
  const [snapshot, setSnapshot] = useState<View>(() => view(session))
  const [cover, setCover] = useState(true)
  const [muted, setMuted] = useState(false)
  const [card, setCard] = useState(false)
  const sounds = useRef<Sounds | null>(null)
  const hole = round.course[snapshot.hole - 1]

  const refresh = useCallback(() => setSnapshot(view(session)), [session])

  /** Audio may only start from a gesture, so the first one starts it. */
  const wake = useCallback(() => {
    sounds.current ??= createSounds()
  }, [])
  useEffect(() => () => sounds.current?.close(), [])

  const begin = useCallback(
    (next: number) => {
      restart(session, next)
      setRound({ seed: next, course: session.course })
      setCard(false)
      refresh()
      if (ownsAddress) remember(next)
    },
    [session, refresh, ownsAddress],
  )

  /** On the click: sound may start, and the round starts under the fading card. */
  const play = useCallback(() => {
    wake()
    begin(round.seed)
  }, [round, begin, wake])

  const reroll = useCallback(() => {
    wake()
    begin(freshSeed())
  }, [begin, wake])

  const mute = useCallback(() => {
    wake()
    setMuted((was) => {
      sounds.current?.setMuted(!was)
      return !was
    })
  }, [wake])

  const map = useCallback(() => {
    toggleOverview(session)
    refresh()
  }, [session, refresh])

  const finished = !cover && snapshot.phase === 'done'
  const [pad] = useState(() => padSheet(session))
  usePad(pad, !cover && !card && !finished)

  return (
    <div className="relative h-full w-full touch-none select-none overflow-hidden" style={{ background: SKY.zenith }}>
      <GolfStyles />
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 3, 6], fov: 50, near: 0.05, far: 1200 }} gl={{ antialias: false }}>
        <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />
        <hemisphereLight args={[SKY.horizon, SKY.zenith, 1.4]} />
        <directionalLight position={[3, 8, 2]} intensity={1.4} />

        <Sky hole={hole} />
        <Horizon seed={round.seed} hole={hole} />
        <Fairway hole={hole} session={session} />
        <Furniture hole={hole} session={session} />
        <Cup hole={hole} session={session} />
        <Ball hole={hole} session={session} />
        <AimGuide hole={hole} session={session} active={!cover} />

        <Driver session={session} cover={cover} sounds={sounds} onChange={refresh} />
        <CameraRig hole={hole} session={session} cover={cover} />
        <PuttInput session={session} enabled={!cover && !card && !finished} onChange={refresh} onGesture={wake} />
        <Bloom />
      </Canvas>

      {cover ? (
        <Cover code={snapshot.code} onPlay={play} onGone={() => setCover(false)} onReroll={reroll} />
      ) : (
        <Hud view={snapshot} muted={muted} onMap={map} onMute={mute} onCard={() => setCard(true)} />
      )}
      {(card || finished) && (
        <Scorecard
          view={snapshot}
          final={finished}
          onAgain={() => begin(round.seed)}
          onNew={() => begin(freshSeed())}
          onClose={() => setCard(false)}
        />
      )}
    </div>
  )
}
