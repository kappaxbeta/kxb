'use client'

import { useEffect, useRef } from 'react'

import { finished, loopOf, playWord } from '@/app/world/_ink/demo-frame'
import { createNeon } from '@/app/world/_ink/neon'
import type { Sample } from '@/app/world/_ink/samples'

/**
 * A word, drawing itself, in the same ink the pen writes with.
 *
 * A still picture of an X does not teach the thing that actually matters,
 * which is that it is *two strokes, one after the other* - and neither does a
 * sentence saying so, in a HUD nobody reads. So the book draws it: the stroke
 * appears at the speed a hand moves, the second follows, they hold for a beat
 * and fade, and it starts again.
 *
 * Same renderer as the pen, same palette, same taper. That is the point of
 * having taken the ink out into `neon.ts` - the demonstration cannot drift
 * from the thing it demonstrates, because there is only one of them.
 */

export function GlyphDemo({ sample, className }: { sample: Sample; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return

    const neon = createNeon(canvas)
    if (!neon) return

    let width = 0
    let height = 0
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const size = () => {
      const box = parent.getBoundingClientRect()
      width = box.width
      height = box.height
      neon.resize(width, height, Math.min(window.devicePixelRatio || 1, 2))
    }
    size()
    const observer = new ResizeObserver(() => {
      size()
      // A resize while nothing is animating would otherwise leave the last
      // frame stretched until the loop came round again - and under reduced
      // motion there is no loop to come round.
      if (calm) playWord(neon, sample, { width, height }, finished(sample))
    })
    observer.observe(parent)

    if (calm) {
      // The finished word, held. Somebody who has asked their browser not to
      // animate things has not asked to be told less.
      playWord(neon, sample, { width, height }, finished(sample))
      return () => {
        observer.disconnect()
        neon.destroy()
      }
    }

    const started = performance.now()
    const loop = loopOf(sample)
    let frame = requestAnimationFrame(function tick(now: number) {
      frame = requestAnimationFrame(tick)
      playWord(neon, sample, { width, height }, ((now - started) / 1000) % loop)
    })

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      neon.destroy()
    }
  }, [sample])

  return (
    <div className={`relative shrink-0 ${className ?? ''}`}>
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
    </div>
  )
}
