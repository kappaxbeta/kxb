'use client'

import { useEffect, useRef, useState } from 'react'
import { usePad } from '@kxb/gamepad'

import styles from './bowling.module.css'
import { Cover, CoverTitle, Emblem } from './cover'
import { startEngine, type Engine } from './engine'
import { padSheet } from './gamepad'
import { t } from './german'
import { Scoreboard } from './scoreboard'
import { toastFor, verdict, type Toast } from './toast'

/**
 * Pity Bowling 2D: a rainbow lane in a holographic room.
 *
 * This component is the frame around the game and nothing more. The canvas
 * and everything that moves on it belong to ./engine, which runs from the
 * moment this mounts so the lane is already alive behind the cover. What
 * lives in React is what changes a few times a minute: the sheet, the toast,
 * whether the bumpers are up, and which card - if any - is showing.
 *
 * Folder map: ./lane is the geometry, ./bodies ./contact ./physics move
 * things, ./score keeps score, ./game is the frame-by-frame machine, ./swipe
 * and ./input read the hand, ./draw-* paint, ./sound makes noise.
 */

type Card = 'cover' | 'over' | null

export function BowlingScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const [rolls, setRolls] = useState<number[]>([])
  const [bumpers, setBumpers] = useState(false)
  const [toast, setToast] = useState<{ id: number; toast: Toast } | null>(null)
  const [card, setCard] = useState<Card>('cover')
  const [final, setFinal] = useState(0)
  const [thrown, setThrown] = useState(false)
  const [pad] = useState(padSheet)
  usePad(pad, card === null)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = startEngine(canvas, (e, s) => {
      setRolls(s.rolls)
      setBumpers(s.bumpers)
      if (e.type === 'throw') setThrown(true)
      if (e.type === 'result') {
        const t = toastFor(e)
        if (t) setToast(prev => ({ id: (prev?.id ?? 0) + 1, toast: t }))
      }
      if (e.type === 'over') {
        setFinal(e.score)
        // Let the last toast land before the card comes up.
        window.setTimeout(() => setCard('over'), 1200)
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

  const open = () => {
    if (card === 'over') {
      engineRef.current?.restart()
      setRolls([])
      setBumpers(false)
      setToast(null)
    }
    engineRef.current?.setEnabled(true)
  }

  return (
    <div className={styles.root}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={t('Bowling lane')} />
      <div className={styles.scan} />

      <div className={styles.top}>
        <div className={styles.titleRow}>
          <span className={`${styles.title} ${styles.holoText}`}>Pity Bowling 2D</span>
          {bumpers && <span className={styles.pill}>{t('pity bumpers up')}</span>}
          <span className={styles.spacer} />
          <button
            type="button"
            className={styles.iconButton}
            onClick={toggleMute}
            aria-label={muted ? t('Sound on') : t('Sound off')}
            aria-pressed={muted}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
        <Scoreboard rolls={rolls} />
      </div>

      {toast && (
        <div
          key={toast.id}
          className={styles.toast}
          data-tone={toast.toast.tone}
          onAnimationEnd={e => {
            if (e.target === e.currentTarget) setToast(null)
          }}
          role="status"
        >
          <span className={`${styles.toastBig} ${toast.toast.tone === 'rainbow' ? styles.holoText : ''}`}>
            {toast.toast.big}
          </span>
          {toast.toast.small && <span className={styles.toastSmall}>{toast.toast.small}</span>}
        </div>
      )}

      {!thrown && card === null && (
        <div className={styles.hint}>
          <span className={styles.hintMain}>{t('Flick toward the pins')}</span>
          <span className={styles.hintKeys}>{t('curl the flick to hook · keys: arrows, A D aim, Q E spin, hold Space')}</span>
        </div>
      )}

      {card === 'cover' && (
        <Cover action={t('Bowl')} onPress={open} onGo={() => setCard(null)}>
          <Emblem />
          <CoverTitle />
          <p className={styles.coverLine}>
            {t("A rainbow lane, a room that isn't there, and bumpers for anyone who needs them.")}
          </p>
          <span className={styles.coverKeys}>{t('flick toward the pins · curl it to hook')}</span>
        </Cover>
      )}

      {card === 'over' && (
        <Cover action={t('Bowl again')} onPress={open} onGo={() => setCard(null)}>
          <span className={styles.coverKicker}>{t('final score')}</span>
          <span className={`${styles.finalScore} ${styles.holoText}`}>{final}</span>
          <p className={styles.coverLine}>{verdict(final)}</p>
        </Cover>
      )}
    </div>
  )
}
