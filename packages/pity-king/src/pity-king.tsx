'use client'

import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Look } from './camera-rig'
import { usePad } from '@kxb/gamepad'
import { padSheet } from './gamepad'
import { Controls } from './controls'
import { Cover } from './cover'
import { Hud } from './hud'
import { HOLO } from './palette'
import { freshSeed, towerCode } from './random'
import { noButtons } from './runner'
import { Scene } from './scene'
import { Scorecard } from './scorecard'
import { newSession, restart, view, type View } from './session'
import { createSounds, type Sounds } from './sound'
import { KingStyles } from './styles'

/**
 * Pity King: climb a hologram tower of neon girders while a king made of light
 * rolls rings down at you. Three towers, played flat or deep.
 *
 * This file is only assembly. The towers are grown in ./generate from a seed
 * (./random) to the measurements in ./tower; the climber runs by ./runner, the
 * rings roll by ./rings, the king's pity is ./pity, and ./session clocks the
 * round. ./scene puts the pictures together - ./backdrop, ./structure, ./king,
 * ./climber, ./rings-view, ./treasures and ./sparks, seen through
 * ./camera-rig - and ./preview runs that scene by itself for a shop window.
 * The hands are ./controls; the screens ./cover, ./hud and ./scorecard.
 *
 * The round lives outside React in one mutable session, as in Pity Golf;
 * React holds which tower is up (so a new one re-renders the girders) and a
 * small view for the HUD.
 */

/** Keep the towers in the address bar, so a reload or a shared link is the same climb. */
function remember(seed: number): void {
  const url = new URL(window.location.href)
  url.searchParams.set('towers', towerCode(seed))
  window.history.replaceState(null, '', url)
}

export function PityKing({
  seed,
  ownsAddress = true,
  startLook = '3d',
}: {
  seed: number
  /**
   * Whether the tower code may be written into the address bar. True on its
   * own page; false inside an XP room, whose URL belongs to the room.
   */
  ownsAddress?: boolean
  startLook?: Look
}) {
  const [session] = useState(() => newSession(seed))
  const [buttons] = useState(noButtons)
  const [snapshot, setSnapshot] = useState<View>(() => view(session))
  const [cover, setCover] = useState(true)
  const [look, setLook] = useState<Look>(startLook)
  const [muted, setMuted] = useState(false)
  const [card, setCard] = useState(false)
  const sounds = useRef<Sounds | null>(null)

  const refresh = useCallback(() => setSnapshot(view(session)), [session])

  /** Audio may only start from a gesture, so the first one starts it. */
  const wake = useCallback(() => {
    sounds.current ??= createSounds()
  }, [])
  useEffect(() => () => sounds.current?.close(), [])

  const begin = useCallback(
    (next: number) => {
      restart(session, next)
      setCard(false)
      refresh()
      if (ownsAddress) remember(next)
    },
    [session, refresh, ownsAddress],
  )

  /** On the click: sound may start, and the round starts under the fading art. */
  const play = useCallback(() => {
    wake()
    begin(session.seed)
  }, [begin, wake, session])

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

  const flip = useCallback(() => setLook((was) => (was === '3d' ? '2d' : '3d')), [])

  const finished = !cover && snapshot.phase === 'done'
  const [pad] = useState(padSheet)
  usePad(pad, !cover && !card && !finished)

  return (
    <div className="relative h-full w-full touch-none select-none overflow-hidden" style={{ background: HOLO.void }}>
      <KingStyles />
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 8, 30], fov: 44, near: 0.1, far: 2000 }} gl={{ antialias: false }}>
        <Scene session={session} buttons={buttons} cover={cover} look={look} sounds={sounds} onChange={refresh} />
      </Canvas>

      {cover ? (
        <Cover
          code={snapshot.code}
          look={look}
          onLook={flip}
          onPlay={play}
          onGone={() => setCover(false)}
          onReroll={reroll}
        />
      ) : (
        <>
          <Hud view={snapshot} look={look} muted={muted} onLook={flip} onMute={mute} onCard={() => setCard(true)} />
          <Controls buttons={buttons} enabled={!card && !finished} onGesture={wake} />
        </>
      )}
      {(card || finished) && (
        <Scorecard
          view={snapshot}
          final={finished}
          onAgain={() => begin(session.seed)}
          onNew={() => begin(freshSeed())}
          onClose={() => setCard(false)}
        />
      )}
    </div>
  )
}
