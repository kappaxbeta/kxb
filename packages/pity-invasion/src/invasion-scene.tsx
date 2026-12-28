'use client'

import { useEffect, useRef, useState } from 'react'
import { usePad } from '@kxb/gamepad'

import { keepBest, readBest } from './best'
import { Cover } from './cover'
import { startEngine, type Engine } from './engine'
import { pityOf, START_LIVES } from './game'
import { padSheet } from './gamepad'
import { t } from './german'
import { Hud } from './hud'
import styles from './invasion.module.css'
import { sorryLine, verdict } from './pity'

/**
 * Pity Invasion: a holographic hyperwave invasion, in 2D.
 *
 * This component is the frame around the game and nothing more. The canvas
 * and everything on it belong to ./engine, which starts in attract mode the
 * moment this mounts, so the invasion is already happening behind the cover.
 * What lives in React is what changes a few times a second at most: the
 * numbers in the HUD, the toast, and which card - if any - is up.
 *
 * Folder map: ./field ./sprites are the board and its art; ./formation
 * ./shields ./game are the rules, ./pity is the joke, ./demo the attract
 * pilot; ./input reads hands, ./sound makes noise; ./view ./sprite-bank
 * ./draw-* ./particles paint; ./cover is the box art.
 */

type Card = 'cover' | 'over' | null

interface Toast {
  id: number
  big: string
  small?: string
}

interface Ending {
  score: number
  wave: number
  pity: number
  landed: boolean
  best: number
}

export function InvasionScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const [card, setCard] = useState<Card>('cover')
  const [score, setScore] = useState(0)
  // Read after mount: the server has no storage, and the first render must agree with it.
  const [best, setBest] = useState(0)
  const [wave, setWave] = useState(1)
  const [lives, setLives] = useState(START_LIVES)
  const [pity, setPity] = useState(0)
  const [toast, setToast] = useState<Toast | null>(null)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [muted, setMuted] = useState(false)
  const [played, setPlayed] = useState(false)
  const [pad] = useState(padSheet)
  usePad(pad, card === null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    setBest(readBest())
    const say = (big: string, small?: string) => setToast(prev => ({ id: (prev?.id ?? 0) + 1, big, small }))
    const engine = startEngine(canvas, (e, g) => {
      switch (e.type) {
        case 'score':
          setScore(e.score)
          if (e.score === 0) {
            setWave(1)
            setLives(g.lives)
            setPity(0)
          }
          break
        case 'lost':
          setLives(e.lives)
          setPity(e.pity)
          if (e.lives > 0) {
            say(t(e.landed ? 'THEY LANDED' : 'SHIP DOWN'), sorryLine(e.pity))
          }
          break
        case 'spare':
          setLives(e.lives)
          break
        case 'cleared':
          say(t('WAVE {n} CLEAR', { n: e.wave }), t('hyperwave engaged'))
          break
        case 'wave':
          setWave(e.wave)
          break
        case 'over': {
          const kept = keepBest(e.score)
          setBest(kept)
          setEnding({ score: e.score, wave: e.wave, pity: pityOf(g), landed: e.landed, best: kept })
          // Let the wreck burn for a moment before the card comes up.
          window.setTimeout(() => {
            setCard('over')
            engineRef.current?.attract()
          }, 1400)
          break
        }
      }
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    engineRef.current?.setMuted(next)
  }

  const play = () => {
    setToast(null)
    setEnding(null)
    setPlayed(true)
    engineRef.current?.play()
  }

  return (
    <div className={`${styles.root} font-pixel`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={t('Pity Invasion: the board')} />
      <div className={styles.scan} />

      {card === null && (
        <Hud score={score} best={best} wave={wave} lives={lives} pity={pity} muted={muted} onMute={toggleMute} />
      )}

      {toast && card === null && (
        <div
          key={toast.id}
          className={styles.toast}
          role="status"
          onAnimationEnd={e => {
            if (e.target === e.currentTarget) setToast(null)
          }}
        >
          <span className={`${styles.toastBig} ${styles.holoText}`}>{toast.big}</span>
          {toast.small && <span className={styles.toastSmall}>{toast.small}</span>}
        </div>
      )}

      {played && card === null && score === 0 && (
        <div className={styles.hint}>
          <span className={styles.hintMain}>{t('Hold to fire, slide to steer')}</span>
          <span className={styles.hintKeys}>{t('or arrows / A D to move · space to fire')}</span>
        </div>
      )}

      {card === 'cover' && <Cover best={best} onPlay={play} onGone={() => setCard(null)} />}

      {card === 'over' && ending && (
        <div className={styles.over}>
          <div className={styles.card}>
            <span className={styles.kicker}>{t(ending.landed ? 'they landed' : 'game over')}</span>
            <span className={`${styles.final} ${styles.holoText}`}>{ending.score}</span>
            <p className={styles.line}>{verdict(ending.score, ending.pity)}</p>
            <div className={styles.facts}>
              <span>{t('wave {n}', { n: ending.wave })}</span>
              <span>{t('best {n}', { n: ending.best })}</span>
            </div>
            <button
              type="button"
              autoFocus
              className={styles.again}
              onClick={() => {
                play()
                setCard(null)
              }}
            >
              {t('PLAY AGAIN')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
