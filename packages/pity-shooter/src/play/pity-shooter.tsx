'use client'

import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { choose, mine, moveTo, play, stepOut, type Session } from '../net'
import { addMatch, awardsFor, DEFAULTS, ranked, type Career, type Cue, type Settings } from '../rules'
import { newStage, Scene, type Stage } from '../scene'
import { freshSeed, islandCode } from '../world'
import { readBoard } from './board'
import { keepCareer, loadCareer } from './career-store'
import { Cover } from './cover'
import { EndCard, type Ending } from './end-card'
import { padSheet } from './gamepad'
import { newHands, settleHands, steer } from './hands'
import { Hud } from './hud'
import { grab, letMouseGo, Mouse } from './mouse'
import { noNews, report, type News } from './news'
import { Pause } from './pause'
import { createSounds, type Sounds } from './sound'
import { Thumbs } from './thumbs'
import { useSession } from './use-session'
import { readView, same, type View } from './view'

/**
 * Pity Shooter: a first-person fight on an island grown from a number, against
 * bots, against people, or against both.
 *
 * This file is only assembly. The island is ../world, the fight ../rules, the
 * other fighters ../bots or - over the wire - ../net, and the picture ../scene.
 * Here are the hands (./hands, ./mouse, ./thumbs), the noise (./sound) and the
 * four screens: ./cover, ./hud, ./pause and ./end-card.
 *
 * The match lives outside React in one mutable session. React holds a small
 * copy of it, taken a dozen times a second (./view), and which screen is up.
 */

export type PityShooterProps = {
  seed: number
  settings?: Partial<Settings>
  /** Who you are and how to reach the others. Absent, you are alone with the bots. */
  host?: XpHost | null
  topic?: string
  /** Whether the island code may be written into the address bar. True on its own page, false in somebody's room. */
  ownsAddress?: boolean
  /** A link that brings somebody into this room, if there is one to give out. */
  invite?: string | null
  /** Opens a room to play with other people in, where that is possible and this is not already one. */
  onTogether?: () => void
  /** Something the page around the game needs said on the cover. */
  notice?: string | null
  /** Something outside has said go: skip the cover's question and begin. */
  started?: boolean
}

export function PityShooter({
  seed,
  settings,
  host = null,
  topic = '',
  ownsAddress = true,
  invite = null,
  onTogether,
  notice = null,
  started = false,
}: PityShooterProps) {
  const [chosen] = useState<Settings>(() => ({ ...DEFAULTS, ...settings }))
  const { session, lost } = useSession({ seed, settings: chosen, host, topic })
  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#03020c]">
      {session ? (
        <Game
          session={session}
          ownsAddress={ownsAddress}
          invite={invite}
          onTogether={onTogether}
          notice={lost ? t('Could not reach the room, so this is just you and the bots.') : notice}
          started={started}
        />
      ) : (
        <p className="grid h-full place-items-center font-pixel text-xl text-white/80" role="status">
          {t('Finding the island…')}
        </p>
      )}
    </div>
  )
}

/** Keep the island in the address bar, so a reload or a shared link is the same one. */
function remember(seed: number): void {
  const url = new URL(window.location.href)
  url.searchParams.set('island', islandCode(seed))
  window.history.replaceState(null, '', url)
}

const VIEW_EVERY = 80

type Screen = 'cover' | 'fight' | 'ended'

type GameProps = Required<Pick<PityShooterProps, 'ownsAddress' | 'started'>> &
  Pick<PityShooterProps, 'onTogether'> & { session: Session; invite: string | null; notice: string | null }

function Game({ session, ownsAddress, invite, onTogether, notice, started }: GameProps) {
  const root = useRef<HTMLDivElement>(null)
  const [stage] = useState(() => newStage(session))
  const [hands] = useState(newHands)
  const [loud] = useState(() => new Map<string, number>())
  const [view, setView] = useState<View>(() => readView(session))
  const [news, setNews] = useState<News>(noNews)
  const [screen, setScreen] = useState<Screen>('cover')
  const [free, setFree] = useState(false)
  const [board, setBoard] = useState(false)
  const [muted, setMuted] = useState(false)
  const [career, setCareer] = useState<Career | null>(null)
  const [ending, setEnding] = useState<Ending | null>(null)
  const sounds = useRef<Sounds | null>(null)
  const online = session.link !== null

  // Storage is read after mounting: the server drew the cover without it, and so must the first render.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCareer(loadCareer())
  }, [])
  useEffect(() => () => sounds.current?.close(), [])
  useEffect(() => letMouseGo, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = readView(session, stage.zoom)
      setView((was) => (same(was, next) ? was : next))
    }, VIEW_EVERY)
    return () => window.clearInterval(timer)
  }, [session, stage])

  /** Audio may only start from a gesture, so the first one starts it. */
  const wake = useCallback(() => {
    sounds.current ??= createSounds()
  }, [])

  const before = useCallback((live: Stage, dt: number) => steer(live, hands, dt), [hands])

  const after = useCallback(
    (cues: readonly Cue[]) => {
      if (cues.length === 0) return
      settleHands(stage, hands)
      sounds.current?.hear(session, cues)
      for (const cue of cues) if (cue.type === 'shot' || cue.type === 'lob') loud.set(cue.by, session.match.now)
      setNews((was) => report(was, session, cues))
      if (cues.some((cue) => cue.type === 'started') && session.playing) {
        look(stage, true)
        setEnding(null)
        setScreen('fight')
      }
      if (cues.some((cue) => cue.type === 'over') && session.playing) {
        letMouseGo()
        setBoard(false)
        setFree(false)
        setScreen('ended')
        const you = mine(session)
        const won = session.match.winner === session.me.id
        setEnding(readEnding(session))
        if (you) {
          const total = addMatch(loadCareer(), you.tally, won)
          keepCareer(total)
          setCareer(total)
        }
      }
    },
    [session, stage, hands, loud],
  )

  // Other people's numbers arrive a moment after the whistle, so the card is read again for a few seconds.
  useEffect(() => {
    if (screen !== 'ended' || !online) return
    const timer = window.setInterval(() => setEnding(readEnding(session)), 700)
    return () => window.clearInterval(timer)
  }, [screen, online, session])

  const enter = useCallback(() => {
    grab(root.current)
    play(session)
    look(stage, true)
    setNews(noNews())
    setEnding(null)
    setFree(false)
    setScreen('fight')
    if (ownsAddress) remember(session.match.island.seed)
  }, [session, stage, ownsAddress])

  useEffect(() => {
    // A room with a whistle of its own has blown it. No gesture, so the mouse is taken on the first click.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (started) enter()
  }, [started, enter])

  const reroll = useCallback(() => {
    moveTo(session, freshSeed())
    if (ownsAddress) remember(session.match.island.seed)
    setView(readView(session))
  }, [session, ownsAddress])

  const leave = useCallback(() => {
    letMouseGo()
    stepOut(session)
    look(stage, false)
    setFree(false)
    setBoard(false)
    setScreen('cover')
  }, [session, stage])

  const letLoose = useCallback(() => {
    if (session.match.phase === 'over') return
    hush(session, true)
    setFree(true)
  }, [session])

  const goOn = useCallback(() => {
    hush(session, false)
    setFree(false)
    grab(root.current)
  }, [session])

  const mute = useCallback(() => {
    wake()
    setMuted((was) => {
      sounds.current?.setMuted(!was)
      return !was
    })
  }, [wake])

  const settings = useCallback(
    (change: Partial<Settings>) => {
      choose(session, change)
      setView(readView(session))
    },
    [session],
  )

  const canvas = useMemo(
    () => (
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 26, 40], fov: 58, near: 0.05, far: 1200 }} gl={{ antialias: false }}>
        <Scene stage={stage} before={before} after={after} />
      </Canvas>
    ),
    [stage, before, after],
  )

  const fighting = screen === 'fight' && !free
  const pad = useMemo(() => padSheet(hands, letLoose), [hands, letLoose])
  usePad(pad, fighting)
  return (
    <div ref={root} className="absolute inset-0" onPointerDown={wake}>
      {canvas}
      {fighting && (
        <>
          <Mouse target={root} hands={hands} onFree={letLoose} onBoard={setBoard} onMute={mute} />
          <Thumbs hands={hands} onGesture={wake} />
        </>
      )}
      {screen === 'fight' && (
        <Hud view={view} news={news} session={session} loud={loud} board={board} hosted={!ownsAddress} muted={muted} onMute={mute} onLeave={leave} />
      )}
      {screen === 'fight' && free && <Pause stopped={!online} onBack={goOn} onLeave={leave} />}
      {screen === 'cover' && (
        <Cover
          view={view}
          career={career}
          online={online}
          invite={online ? invite : null}
          onTogether={online ? undefined : onTogether}
          notice={online ? null : notice}
          onSettings={settings}
          onPlay={() => {
            wake()
            enter()
          }}
          onReroll={reroll}
        />
      )}
      {screen === 'ended' && ending && career && (
        <EndCard
          view={view}
          ending={ending}
          career={career}
          onAgain={enter}
          onNew={() => {
            reroll()
            enter()
          }}
          onLeave={leave}
        />
      )}
    </div>
  )
}

function look(stage: Stage, eyes: boolean): void {
  stage.eyes = eyes
}

function hush(session: Session, paused: boolean): void {
  session.paused = paused
}

function readEnding(session: Session): Ending {
  const { match, me } = session
  return {
    rows: readBoard(session),
    awards: awardsFor(ranked(match)),
    mine: mine(session)?.tally ?? null,
    won: match.winner === me.id,
  }
}
