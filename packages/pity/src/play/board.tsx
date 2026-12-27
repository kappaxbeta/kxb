'use client'

import { useEffect, useRef } from 'react'

import { COLUMNS } from '../rules/well'
import { VISIBLE, draw } from './draw'
import { paint } from './fx/paint'
import { createShow } from './fx/show'
import { createGems } from './gems'
import type { Run } from './run'

/**
 * The canvases, and the only clock in the game.
 *
 * Two of them. The well is exactly the well; the one above it reaches past every
 * edge, because an explosion that stops at a border is a picture of one. It
 * takes no clicks, so the panels it covers still work.
 *
 * The well fills whatever box it is given with the largest whole block that
 * fits. Whole pixels, or the seams between blocks shimmer as they fall.
 */

/** How far the second canvas reaches past the well, in blocks. */
const SPILL = 7

const size2d = (canvas: HTMLCanvasElement, width: number, height: number, ratio: number) => {
  canvas.width = width
  canvas.height = height
  canvas.style.width = `${width / ratio}px`
  canvas.style.height = `${height / ratio}px`
}

export function Board({ run, shout }: { run: Run; shout: string }) {
  const box = useRef<HTMLDivElement>(null)
  const well = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const frame = box.current
    const [below, above] = [well.current, over.current]
    const [ctx, sky] = [below?.getContext('2d'), above?.getContext('2d')]
    if (!frame || !below || !above || !ctx || !sky) return

    let size = 0
    const fit = () => {
      const ratio = window.devicePixelRatio || 1
      const room = Math.min(frame.clientWidth / COLUMNS, frame.clientHeight / VISIBLE)
      size = Math.max(1, Math.floor(room * ratio))
      size2d(below, size * COLUMNS, size * VISIBLE, ratio)
      size2d(above, size * (COLUMNS + SPILL * 2), size * (VISIBLE + SPILL * 2), ratio)
    }
    const watch = new ResizeObserver(fit)
    watch.observe(frame)
    fit()

    const show = createShow(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    const gems = createGems()
    let last = performance.now()
    let handle = 0
    const loop = (now: number) => {
      const passed = now - last
      last = now
      run.advance(passed)

      const game = run.game()
      const state = show.advance(game, passed)
      draw(ctx, game, size, state, gems)

      sky.setTransform(1, 0, 0, 1, 0, 0)
      sky.clearRect(0, 0, above.width, above.height)
      sky.setTransform(size, 0, 0, size, SPILL * size, SPILL * size)
      paint(sky, state, now, shout)

      const jolt = (speed: number) => (Math.sin(now / speed) * state.shake).toFixed(3)
      // `em` is a block here, so a shake is the same shake at every size.
      frame.style.fontSize = `${below.clientWidth / COLUMNS}px`
      frame.style.transform = state.shake > 0.005 ? `translate(${jolt(13)}em, ${jolt(17)}em)` : ''
      handle = requestAnimationFrame(loop)
    }
    handle = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(handle)
      watch.disconnect()
    }
  }, [run, shout])

  return (
    <div ref={box} className="relative h-full w-full">
      <canvas
        ref={well}
        className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 rounded-xl shadow-[0_0_0_2px_rgb(255_255_255/0.28),0_0_0_6px_rgb(255_255_255/0.08),0_0_60px_rgb(63_201_143/0.25)]"
      />
      <canvas
        ref={over}
        className="pointer-events-none absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
      />
    </div>
  )
}
