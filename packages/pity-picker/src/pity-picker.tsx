'use client'

import { useEffect, useRef, useState } from 'react'
import { usePad } from '@kxb/gamepad'
import { Cover } from './cover'
import { EndCard } from './end-card'
import { startEngine, type Engine, type Snapshot } from './engine'
import { padSheet } from './gamepad'
import { t } from './german'
import { Hud } from './hud'
import { sorryLine } from './pity'
import styles from './picker.module.css'
import { freshSeed, mazeCode } from './random'

/**
 * Pity Picker: a holographic maze, a prism picking it clean, four glitches
 * after you - and every time they catch you, they feel a little worse about
 * it.
 *
 * This component is the frame round the game and nothing more. The canvas and
 * everything that moves on it belong to ./engine, which starts the moment this
 * mounts so the cover has a maze being played behind it. What lives in React
 * is what changes a few times a second at most: the score, the lives, the
 * pity, a toast, and which card is up.
 *
 * Folder map: ./grid is the vocabulary, ./maze grows a board from a seed,
 * ./mover ./glitches ./game are the rules, ./pity is the mercy, ./autopilot
 * plays the demo, ./input reads the hand, ./draw-* and ./effects paint,
 * ./sound makes noise; ./cover ./hud ./end-card are the screens.
 */

const BEST_KEY = 'kxb:pity-picker:best'

/** Keep the maze in the address bar, so a reload or a shared link is the same run. */
function remember(seed: number): void {
  const url = new URL(window.location.href)
  url.searchParams.set('maze', mazeCode(seed))
  window.history.replaceState(null, '', url)
}

/** The best score on this browser. Storage can be refused (private mode, a sandbox): then there is no best. */
function recordBest(score: number): number {
  try {
    const best = Math.max(score, Number(window.localStorage.getItem(BEST_KEY)) || 0)
    window.localStorage.setItem(BEST_KEY, String(best))
    return best
  } catch {
    return score
  }
}

interface Toast {
  id: number
  big: string
  small?: string
}

export function PityPicker({
  seed,
  ownsAddress = true,
}: {
  seed: number
  /**
   * Whether the maze code may be written into the address bar. True on its own
   * page; false inside an XP room, whose URL belongs to the room.
   */
  ownsAddress?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const [initial] = useState(seed)
  const [runSeed, setRunSeed] = useState(seed)
  const [cover, setCover] = useState(true)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [over, setOver] = useState(false)
  const [best, setBest] = useState(0)
  const [moved, setMoved] = useState(false)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return
    const say = (big: string, small?: string) => setToast((prev) => ({ id: (prev?.id ?? 0) + 1, big, small }))
    const engine = startEngine(canvas, root, initial, (e, s) => {
      setSnapshot(s)
      if (e.type === 'pick' || e.type === 'prism') setMoved(true)
      if (e.type === 'pity') say(t('PITY ×{n}', { n: e.caught }), sorryLine(e.caught))
      if (e.type === 'clear') say(t('MAZE CLEAN'), t(s.lives > 0 ? '+1 life · a new maze grows' : 'a new maze grows'))
      if (e.type === 'over') {
        setBest(recordBest(s.score))
        // Let the shatter finish before the card comes up.
        window.setTimeout(() => setOver(true), 500)
      }
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [initial])

  const start = (next: number) => {
    setOver(false)
    setToast(null)
    setMoved(false)
    engineRef.current?.play(next)
  }

  const reroll = () => {
    const next = freshSeed()
    setRunSeed(next)
    engineRef.current?.demo(next)
    if (ownsAddress) remember(next)
  }

  const fresh = () => {
    const next = freshSeed()
    setRunSeed(next)
    if (ownsAddress) remember(next)
    start(next)
  }

  const mute = () => {
    const next = !muted
    setMuted(next)
    engineRef.current?.setMuted(next)
  }

  const playing = !cover && snapshot !== null
  const [pad] = useState(padSheet)
  usePad(pad, playing && !over)

  return (
    <div ref={rootRef} className={`${styles.root} font-pixel`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={t('Pity Picker maze')} />
      <div className={styles.scan} />

      {playing && <Hud snapshot={snapshot} muted={muted} onMute={mute} />}

      {playing && !moved && snapshot.phase !== 'over' && (
        <div className={styles.hint}>{t('SWIPE · OR ARROW KEYS')}</div>
      )}

      {toast && (
        <div
          key={toast.id}
          className={styles.toast}
          role="status"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setToast(null)
          }}
        >
          <span className={`${styles.toastBig} ${styles.holo}`}>{toast.big}</span>
          {toast.small && <span className={styles.toastSmall}>{toast.small}</span>}
        </div>
      )}

      {cover && (
        <Cover
          code={mazeCode(runSeed)}
          onPlay={() => start(runSeed)}
          onGone={() => setCover(false)}
          onReroll={reroll}
        />
      )}

      {over && snapshot && <EndCard snapshot={snapshot} best={best} onAgain={() => start(runSeed)} onNew={fresh} />}
    </div>
  )
}
