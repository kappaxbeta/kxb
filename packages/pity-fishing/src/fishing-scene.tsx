'use client'

import { useEffect, useRef, useState } from 'react'
import { usePad } from '@kxb/gamepad'

import { keepBest, readBest } from './best'
import { CatchWindow, type Caught } from './catch-window'
import { Cover } from './cover'
import { startEngine, type Engine } from './engine'
import styles from './fishing.module.css'
import { START_LURES } from './game'
import { padSheet } from './gamepad'
import { t } from './german'
import { Hud } from './hud'
import { LastCard, type Ending } from './last-card'
import { quota } from './night'
import { sorryLine } from './pity'
import type { Prompt } from './prompt'

/**
 * Pity Fishing: a neon vaporwave evening on a pier, with fish that feel sorry
 * for you.
 *
 * This component is the frame around the game and nothing more. The canvas and
 * everything on it belong to ./engine, which starts in attract mode the moment
 * this mounts, so somebody is already fishing behind the cover. What lives in
 * React is what changes a few times a second at most.
 *
 * Folder map: ./sea ./species ./fish ./fight ./night are what there is,
 * ./state is an evening of it and ./game the rules between them; ./pity is the
 * joke, ./demo the angler behind the cover; ./input is the one button and
 * ./prompt what to do with it; ./sound says what to play and ./synth plays it;
 * ./camera looks, ./draw-* paint with ./neon and ./pen, ./show turns events
 * into ./particles and ./surface waves; ./cover ./hud ./catch-window
 * ./last-card are the cards.
 */

type Card = 'cover' | 'over' | null

interface Toast {
  id: number
  big: string
  small?: string
}

/** How long the last toast hangs before the last card comes up. */
const WAKE = 700

export function FishingScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const [card, setCard] = useState<Card>('cover')
  const [score, setScore] = useState(0)
  // Read after mount: the server has no storage, and the first render must agree with it.
  const [best, setBest] = useState(0)
  const [night, setNight] = useState(1)
  const [tonight, setTonight] = useState(0)
  const [lures, setLures] = useState(START_LURES)
  const [pity, setPity] = useState(0)
  const [light, setLight] = useState(1)
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [pad] = useState(padSheet)
  usePad(pad, card === null)
  const [caught, setCaught] = useState<Caught | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    setBest(readBest())
    let wake = 0
    const say = (big: string, small?: string) => setToast(prev => ({ id: (prev?.id ?? 0) + 1, big, small }))
    const engine = startEngine(canvas, {
      light: setLight,
      prompt: setPrompt,
      event(e, g) {
        switch (e.type) {
          case 'score':
            setScore(e.score)
            if (e.score > 0) break
            setNight(1)
            setTonight(0)
            setLures(g.lures)
            setPity(0)
            break
          case 'landed':
            setTonight(e.tonight)
            setCaught(prev => ({ id: (prev?.id ?? 0) + 1, kind: e.kind, points: e.points, streak: e.streak, gift: e.gift }))
            break
          case 'snap':
            setLures(e.lures)
            setPity(e.pity)
            say(t('SNAP'), e.lures > 0 ? sorryLine(e.pity) : t('that was the last lure'))
            break
          case 'slip':
            setPity(e.pity)
            break
          case 'enough':
            say(t('ENOUGH'), t('fish on until the sun is down'))
            break
          case 'late':
            say(t('LAST LIGHT'), t('land it and it counts'))
            break
          case 'cleared':
            setLures(e.lures)
            say(t('NIGHT {n} DONE', { n: e.night }), e.spare ? t('somebody left a spare lure') : t('the sea is a bit deeper tomorrow'))
            break
          case 'short':
            setLures(e.lures)
            setPity(e.pity)
            say(t('SUNSET'), t('{n} short, and it cost a lure', { n: e.missing }))
            break
          case 'night':
            setNight(e.night)
            setTonight(g.tonight)
            break
          case 'over': {
            const kept = keepBest(e.score)
            setBest(kept)
            setEnding({ score: e.score, night: e.night, pity: e.pity, best: kept, bucket: { ...g.bucket } })
            wake = window.setTimeout(() => {
              setCard('over')
              engine.attract()
            }, WAKE)
            break
          }
        }
      },
    })
    engineRef.current = engine
    return () => {
      window.clearTimeout(wake)
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  const toggleMute = () => {
    setMuted(!muted)
    engineRef.current?.setMuted(!muted)
  }

  const play = () => {
    setToast(null)
    setCaught(null)
    setEnding(null)
    engineRef.current?.play()
  }

  return (
    <div className={`${styles.root} font-pixel`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={t('Pity Fishing: the pier and the sea')} />
      <div className={styles.scan} />

      {card === null && (
        <Hud
          score={score}
          best={best}
          night={night}
          lures={lures}
          tonight={tonight}
          quota={quota(night)}
          light={light}
          pity={pity}
          muted={muted}
          onMute={toggleMute}
        />
      )}

      {card === null && caught && <CatchWindow key={caught.id} caught={caught} onGone={() => setCaught(null)} />}

      {toast && card === null && (
        <div
          key={toast.id}
          className={styles.toast}
          role="status"
          onAnimationEnd={e => {
            if (e.target === e.currentTarget) setToast(null)
          }}
        >
          <span className={`${styles.toastBig} ${styles.tapeText}`}>{toast.big}</span>
          {toast.small && <span className={styles.toastSmall}>{toast.small}</span>}
        </div>
      )}

      {card === null && prompt && (
        <div key={prompt.text} className={styles.prompt} data-hand={prompt.hand ?? undefined}>
          {prompt.text}
        </div>
      )}

      {card === 'cover' && <Cover best={best} onPlay={play} onGone={() => setCard(null)} />}

      {card === 'over' && ending && (
        <LastCard
          ending={ending}
          onAgain={() => {
            play()
            setCard(null)
          }}
        />
      )}
    </div>
  )
}
