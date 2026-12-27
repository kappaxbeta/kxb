'use client'

import { useEffect, useRef } from 'react'

import { drawFish } from './draw-fish'
import { SPECIES, type Kind } from './species'

/** One fish, standing still, drawn by the same hand as the ones in the sea. */
export function FishIcon({ kind, size, className }: { kind: Kind; size: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = size * dpr
    canvas.height = size * dpr
    // Every kind fills the same box, so a tetra is as good a picture as a marlin.
    const k = (size * dpr) / (SPECIES[kind].size * 3)
    ctx.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2)
    ctx.clearRect(-100, -100, 200, 200)
    drawFish(ctx, kind, { x: SPECIES[kind].size * 0.12, y: 0, phase: 0.6, pity: 1 })
  }, [kind, size])

  return <canvas ref={ref} className={className} style={{ width: size, height: size }} aria-hidden="true" />
}
