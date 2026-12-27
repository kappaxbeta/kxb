import type { ReactNode } from 'react'
import { PAINT } from '../ink'

const Palm = () => (
  <>
    <path fill={PAINT.aqua} d="M18 72V38c0-5 7-5 7 0V22c0-5 7-5 7 0v-4c0-5 7-5 7 0v6c0-5 7-5 7 0v26l4-6c4-3 8 1 5 5L44 72z" />
    <path d="M25 38v8M32 22v22M39 24v20" />
  </>
)

export const STARTER_EMBLEMS: Record<string, ReactNode> = {
  // One finger, and what it is about to touch.
  poke: (
    <>
      <path fill={PAINT.pink} d="M14 34h44c3-4 24-5 26 0 1 4-4 6-10 6h-8c3 3 2 7-1 8 2 3 1 7-2 8 1 4-2 7-6 7H36c-8 0-12-4-22-4z" />
      <path d="M44 48h20M42 56h20" />
      <path strokeWidth={3} d="M94 24l8-8M98 37h11M94 50l8 8" />
    </>
  ),
  // Two hands up.
  flinch: (
    <>
      <Palm />
      <g transform="translate(120 0) scale(-1 1)">
        <Palm />
      </g>
    </>
  ),
  // A sigh, with a curl in it.
  sigh: (
    <>
      <path fill={PAINT.pearl} d="M30 56c-12 0-14-15-3-17 0-14 20-18 26-7 9-7 23 0 20 11 11 0 11 13 1 13z" />
      <path strokeWidth={3.4} d="M40 66h42c10 0 13-13 3-14M50 73h16M84 40c8 0 17-4 13-11-3-5-10-2-8 3" />
    </>
  ),
}
