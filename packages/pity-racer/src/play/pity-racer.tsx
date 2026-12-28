'use client'

import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { usePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { choose, moveTo, myCar, openSession, start, stepOut, type Session } from '../net'
import { DEFAULTS, placeOf, tidy, type Cue, type Settings } from '../race'
import { newStage, Scene, type Stage } from '../scene'
import { courseCode, freshSeed } from '../track'
import { Cover } from './cover'
import { EndCard } from './end-card'
import { padSheet } from './gamepad'
import { newHands, steer } from './hands'
import { Hud } from './hud'
import { Keys } from './keys'
import { report, type News } from './news'
import { Pause } from './pause'
import { keepRace, loadRecords, type Records } from './records'
import { createSounds, type Sounds } from './sound'
import { Thumbs } from './thumbs'
import { useSession } from './use-session'
import { readView, same, type View } from './view'

/**
 * Pity Racer: a neon kart race on a course grown from a number, against bots,
 * against people, or against both.
 *
 * This file is only assembly. The course is ../track, the race ../race, the
 * other drivers ../bots or - over the wire - ../net, and the picture ../scene.
 * Here are the hands (./hands), the noise (./sound) and the screens: ./cover,
 * ./hud, ./pause and ./end-card.
 *
 * The race lives outside React in one mutable session. React holds a small copy
 * of it, taken a dozen times a second (./view), and which screen is up.
 */

export type PityRacerProps = {
  seed: number
  settings?: Partial<Settings>
  /** Who you are and how to reach the others. Absent, you are alone with the bots. */
  host?: XpHost | null
  topic?: string
  /** Whether the course code may be written into the address bar. True on its own page, false in somebody's room. */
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

export function PityRacer({ seed, settings, host = null, topic = '', ownsAddress = true, invite = null, onTogether, notice = null, started = false }: PityRacerProps) {
  const [chosen] = useState(() => tidy({ ...DEFAULTS, ...settings }))
  const { session, lost } = useSession({ seed, settings: chosen, host, topic })
  return (
    // A size container: in a room this is a panel, not the window, and the screens measure themselves against it.
    <div className="relative isolate h-full w-full select-none overflow-hidden bg-[#04021a]" style={{ containerType: 'size' }}>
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
          {t('Warming up the engine…')}
        </p>
      )}
    </div>
  )
}

/** Keep the course in the address bar, so a reload or a shared link is the same one. */
function remember(seed: number): void {
  const url = new URL(window.location.href)
  url.searchParams.set('course', courseCode(seed))
  window.history.replaceState(null, '', url)
}

const watchGlass = (tell: () => void) => {
  const query = window.matchMedia('(pointer: coarse)')
  query.addEventListener('change', tell)
  return () => query.removeEventListener('change', tell)
}
const isGlass = () => window.matchMedia('(pointer: coarse)').matches

// The stage and the session belong to the frame loop. React may ask for things to change, only through these.
const setDriving = (stage: Stage, on: boolean): void => void (stage.driving = on)
const setPaused = (session: Session, on: boolean): void => void (session.paused = on)
const setDemo = (stage: Stage, seed: number, settings: Settings): void =>
  void (stage.demo = openSession({ seed, settings: { ...settings, laps: 9 }, demo: true }))

function drive(stage: Stage, hands: ReturnType<typeof newHands>, dt: number): void {
  const car = myCar(stage.session)
  if (!stage.driving || !car || car.auto || !car.here) {
    stage.back = false
    return
  }
  stage.back = steer(hands, car.wheel, dt)
}

const VIEW_EVERY = 80
/** How long you get to enjoy crossing the line before the card is in the way. */
const SAVOUR = 2200

type Screen = 'cover' | 'race' | 'ended'
type GameProps = Required<Pick<PityRacerProps, 'ownsAddress' | 'started'>> &
  Pick<PityRacerProps, 'onTogether'> & { session: Session; invite: string | null; notice: string | null }

function Game({ session, ownsAddress, invite, onTogether, notice, started }: GameProps) {
  const [stage] = useState(() => {
    const { course, settings } = session.race
    return newStage(session, openSession({ seed: course.seed, settings: { ...settings, laps: 9 }, demo: true }))
  })
  const [hands] = useState(newHands)
  const [view, setView] = useState<View>(() => readView(session))
  const [course, setCourse] = useState(session.race.course)
  const [news, setNews] = useState<News>(null)
  const [screen, setScreen] = useState<Screen>('cover')
  const [paused, setPausedHere] = useState(false)
  const [muted, setMuted] = useState(false)
  const [records, setRecords] = useState<Records | null>(null)
  const [newBest, setNewBest] = useState(false)
  const sounds = useRef<Sounds | null>(null)
  const ending = useRef(0)
  const online = session.link !== null
  const glass = useSyncExternalStore(watchGlass, isGlass, () => false)

  // Storage is read after mounting: the server drew the cover without it, and so must the first render.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecords(loadRecords())
  }, [])
  useEffect(
    () => () => {
      sounds.current?.close()
      sounds.current = null
      window.clearTimeout(ending.current)
    },
    [],
  )

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = readView(session)
      setView((was) => (same(was, next) ? was : next))
      setCourse(session.race.course)
      // The room moved to another course: what goes round behind the cover goes with it.
      if (stage.demo && stage.demo.race.course !== session.race.course) setDemo(stage, session.race.course.seed, session.race.settings)
    }, VIEW_EVERY)
    return () => window.clearInterval(timer)
  }, [session, stage])

  /** Audio may only start from a gesture, so the first one starts it. */
  const wake = useCallback(() => {
    sounds.current ??= createSounds()
  }, [])

  const before = useCallback((live: Stage, dt: number) => drive(live, hands, dt), [hands])

  const after = useCallback(
    (cues: readonly Cue[]) => {
      sounds.current?.hum(session, stage.driving)
      if (cues.length === 0) return
      if (cues.some((cue) => cue.type === 'started') && session.playing) {
        // Anybody in the room can blow the whistle, so this is where a race begins for everyone.
        window.clearTimeout(ending.current)
        setDriving(stage, true)
        setNewBest(false)
        setPausedHere(false)
        setScreen('race')
        setCourse(session.race.course)
        if (ownsAddress) remember(session.race.course.seed)
      }
      if (!stage.driving) return
      sounds.current?.hear(session, cues)
      setNews((was) => report(was, session, cues))
      const home = cues.some((cue) => cue.type === 'finish' && cue.who === session.me.id)
      if (home) {
        const { race, me } = session
        const kept = keepRace(race.course.code, race.cars.get(me.id)?.bestLap ?? null, race.cars.size > 1 && placeOf(race, me.id) === 1)
        setRecords(kept.records)
        setNewBest(kept.newBest)
      }
      if (home || cues.some((cue) => cue.type === 'over')) {
        window.clearTimeout(ending.current)
        ending.current = window.setTimeout(() => {
          setPausedHere(false)
          setPaused(session, false)
          setScreen('ended')
        }, SAVOUR)
      }
    },
    [session, stage, ownsAddress],
  )

  const go = useCallback(
    (seed?: number) => {
      wake()
      start(session, seed)
    },
    [session, wake],
  )

  useEffect(() => {
    // A room with a whistle of its own has blown it.
    if (started) start(session)
  }, [started, session])

  const reroll = useCallback(() => {
    moveTo(session, freshSeed())
    const { race } = session
    setDemo(stage, race.course.seed, race.settings)
    setCourse(race.course)
    setView(readView(session))
    if (ownsAddress) remember(race.course.seed)
  }, [session, stage, ownsAddress])

  const leave = useCallback(() => {
    window.clearTimeout(ending.current)
    stepOut(session)
    setDriving(stage, false)
    setPausedHere(false)
    setNews(null)
    setScreen('cover')
    setView(readView(session))
  }, [session, stage])

  const pause = useCallback(() => {
    if (session.race.phase === 'over') return
    setPausedHere((was) => {
      setPaused(session, !was)
      return !was
    })
  }, [session])

  // Somebody who switches to another tab, alone, comes back to where they were.
  useEffect(() => {
    if (online || screen !== 'race') return
    const hidden = () => {
      if (!document.hidden) return
      setPaused(session, true)
      setPausedHere(true)
    }
    document.addEventListener('visibilitychange', hidden)
    return () => document.removeEventListener('visibilitychange', hidden)
  }, [online, screen, session])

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
      const { race } = session
      if (change.cars !== undefined) setDemo(stage, race.course.seed, race.settings)
      setView(readView(session))
    },
    [session, stage],
  )

  const canvas = useMemo(
    () => (
      <Canvas flat dpr={[1, 1.5]} camera={{ position: [0, 40, 60], fov: 64, near: 0.3, far: 4000 }} gl={{ antialias: false }}>
        <Scene stage={stage} before={before} after={after} />
      </Canvas>
    ),
    [stage, before, after],
  )

  const racing = screen === 'race'
  const [pad] = useState(() => padSheet(hands))
  usePad(pad, racing && !paused)
  return (
    <div className="absolute inset-0" onPointerDown={wake} onKeyDown={wake}>
      {canvas}
      {racing && !paused && <Keys hands={hands} onPause={pause} onMute={mute} />}
      {racing && <Hud view={view} news={news} course={course} glass={glass} muted={muted} onMute={mute} onPause={pause} />}
      {racing && !paused && glass && <Thumbs hands={hands} armed={Boolean(view.you?.item)} />}
      {racing && paused && <Pause stopped={!online} onBack={pause} onLeave={leave} />}
      {screen === 'cover' && (
        <Cover
          view={view}
          course={course}
          records={records}
          online={online}
          invite={online ? invite : null}
          onTogether={online ? undefined : onTogether}
          notice={online ? null : notice}
          onSettings={settings}
          onPlay={() => go()}
          onReroll={reroll}
        />
      )}
      {screen === 'ended' && <EndCard view={view} newBest={newBest} online={online} onAgain={() => go()} onNew={() => go(freshSeed())} onLeave={leave} />}
    </div>
  )
}

