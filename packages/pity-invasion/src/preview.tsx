'use client'

import { useEffect, useRef } from 'react'

import { startEngine } from './engine'
import styles from './invasion.module.css'

/**
 * The invasion with nobody playing: the attract demo and nothing else.
 *
 * For a shop window - the store's top band - where the game should be seen
 * moving before anybody decides to press anything. No HUD, no cover, no
 * sound, no input beyond the sheen leaning toward the pointer; ./demo flies
 * the cannon and loses, over and over, like a cabinet in a corner.
 *
 * It stops drawing whenever it is scrolled out of sight, and does not start
 * at all for somebody who asked for less motion: `poster` (the cartridge's
 * own cover) is shown in its place.
 */
export function InvasionPreview({ poster, label }: { poster?: string; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const engine = startEngine(canvas, () => {}, { top: 6 })
    const seen = new IntersectionObserver(([entry]) => engine.setRunning(entry.isIntersecting))
    seen.observe(canvas)
    return () => {
      seen.disconnect()
      engine.dispose()
    }
  }, [])

  return (
    <div className={styles.root} role="img" aria-label={label}>
      {poster && (
        // Under the canvas: what shows before the first frame, and instead of it for reduced motion.
        // eslint-disable-next-line @next/next/no-img-element -- a fixed-size poster behind a canvas, not content
        <img src={poster} alt="" className={styles.poster} />
      )}
      <canvas ref={canvasRef} className={styles.canvas} style={{ cursor: 'default', touchAction: 'auto' }} />
      <div className={styles.scan} />
    </div>
  )
}
