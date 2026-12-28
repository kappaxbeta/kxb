'use client'

import { useEffect, useRef, useState } from 'react'
import { bindingsOf, nameOf, useShowing } from '@kxb/gamepad'

import styles from './asteroid.module.css'
import { keepBest, readBest } from './best'
import { Cover } from './cover'
import { startEngine, type Engine } from './engine'
import { START_LIVES } from './game'
import { t } from './german'
import { Hud } from './hud'
import { sorryLine, verdict } from './pity'

/**
 * Pity Asteroid: a neon vaporwave field of rocks that feel sorry for you.
 *
 * This component is the frame around the game and nothing more. The canvas
 * and everything on it belong to ./engine, which starts in attract mode the
 * moment this mounts, so a game is already on behind the cover. What lives in
 * React is what changes a few times a second at most: the numbers in the HUD,
 * the toast, and which card - if any - is up.
 *
 * Folder map: ./field ./rocks ./ship ./shots ./saucer are what moves and
 * ./game is the rules between them, ./pity is the joke, ./demo the attract
 * pilot; ./input reads hands, ./sound says what to play and ./synth plays it;
 * ./view ./neon ./ripple ./draw-* ./particles paint; ./cover is the box art.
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
  best: number
}

/** How long the wreck burns before the last card comes up. */
const WRECK = 900

export function AsteroidScene() {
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

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    setBest(readBest())
    let wreck = 0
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
          if (e.lives > 0) say(t('SHIP DOWN'), sorryLine(e.pity))
          break
        case 'spare':
          setLives(e.lives)
          break
        case 'cleared':
          say(t('WAVE {n} CLEAR', { n: e.wave }), t('more rocks are on their way'))
          break
        case 'wave':
          setWave(e.wave)
          break
        case 'over': {
          const kept = keepBest(e.score)
          setBest(kept)
          setEnding({ score: e.score, wave: e.wave, pity: e.pity, best: kept })
          wreck = window.setTimeout(() => {
            setCard('over')
            engine.attract()
          }, WRECK)
          break
        }
      }
    })
    engineRef.current = engine
    return () => {
      window.clearTimeout(wreck)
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
    setEnding(null)
    engineRef.current?.play()
  }

  return (
    <div className={`${styles.root} font-pixel`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={t('Pity Asteroid: the field')} />
      <div className={styles.scan} />

      {card === null && (
        <Hud
          score={score}
          best={best}
          wave={wave}
          lives={lives}
          pity={pity}
          muted={muted}
          onMute={toggleMute}
          onWarp={() => engineRef.current?.warp()}
        />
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
          <span className={`${styles.toastBig} ${styles.tapeText}`}>{toast.big}</span>
          {toast.small && <span className={styles.toastSmall}>{toast.small}</span>}
        </div>
      )}

      {card === null && score === 0 && (
        <div className={styles.hint}>
          <PadHint />
          <span className={`${styles.hintMain} ${styles.hintDesk}`}>{t('Arrows to fly, space to fire')}</span>
          <span className={`${styles.hintKeys} ${styles.hintDesk}`}>
            {t('down to warp · or point, left click to fire, right click to burn')}
          </span>
          <span className={`${styles.hintMain} ${styles.hintTouch}`}>{t('Left thumb flies, right thumb fires')}</span>
          <span className={`${styles.hintKeys} ${styles.hintTouch}`}>{t('push past the ring to burn')}</span>
        </div>
      )}

      {card === 'cover' && <Cover best={best} onPlay={play} onGone={() => setCard(null)} />}

      {card === 'over' && ending && (
        <div className={styles.over}>
          <div className={styles.card}>
            <span className={styles.kicker}>{t('game over')}</span>
            <span className={`${styles.final} ${styles.tapeText}`}>{ending.score}</span>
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

/** The same for whoever has a stick in their hands, with the buttons where that player has put them. */
function PadHint() {
  const { plugged, kind, sheet } = useShowing()
  if (!plugged || !sheet) return null
  const [fire, burn, warp] = [...bindingsOf(sheet).values()].map((button) => (button ? nameOf(button, kind) : '-'))
  const stick = kind === 'joystick'
  return (
    <>
      <span className={`${styles.hintMain} ${styles.hintPad}`}>{stick ? t('Left and right turn, {fire} fires', { fire }) : t('Stick to fly, {fire} to fire', { fire })}</span>
      <span className={styles.hintKeys}>{stick ? t('up to burn · down or {warp} to warp', { warp }) : t('push it all the way or {burn} to burn · {warp} to warp', { burn, warp })}</span>
    </>
  )
}
