import type { ReactNode } from 'react'
import { PAINT } from '../ink'

/** What the crowd throws, and the one thing nobody wanted. */
export const CROWD_EMBLEMS: Record<string, ReactNode> = {
  rose: (
    <>
      <path strokeWidth={4} d="M56 42C52 58 46 68 34 76" />
      <path fill={PAINT.mint} d="M50 58c10-8 20-4 22 2-8 6-18 6-22-2z" />
      <path fill={PAINT.pink} d="M42 26c0-16 40-20 44-2 3 14-10 24-22 22S42 38 42 26z" />
      <path d="M54 26c2-8 18-10 20-2 2 7-8 12-13 8-4-3 0-8 4-6M46 34c6 6 14 8 24 6" />
    </>
  ),
  tomato: (
    <>
      <path fill={PAINT.pink} d="M28 46c0-34 64-34 64 0 0 38-64 38-64 0z" />
      <path fill={PAINT.mint} d="M60 24l-16-6 13-2-1-11 8 9 12-7-5 11 13 5z" />
      <path stroke="#fff" strokeWidth={3} d="M40 40c1-4 3-7 7-9" />
      <path strokeWidth={3} d="M14 30h10M10 44h12M14 58h10" />
    </>
  ),
  tissues: (
    <>
      <path fill={PAINT.pearl} d="M44 40c-4-14 4-16 6-30 6 8 10 2 16-4 0 12 12 16 8 34z" />
      <path fill={PAINT.aqua} d="M20 38h80v34H20z" />
      <path fill={PAINT.dark} d="M38 40c4-6 40-6 44 0-4 5-40 5-44 0z" />
      <path stroke="#fff" d="M28 58c8-6 12 6 20 0s12 6 20 0 12 6 22 0" />
    </>
  ),
  'loose-change': (
    <>
      <circle cx="42" cy="48" r="20" fill={PAINT.gold} />
      <circle cx="42" cy="48" r="13" />
      <path d="M42 41v14" />
      <circle cx="78" cy="34" r="16" fill={PAINT.chrome} />
      <path d="M78 28v12" />
      <circle cx="82" cy="62" r="10" fill={PAINT.pink} />
      <path strokeWidth={3} d="M79 60v.1M85 60v.1M79 65v.1M85 65v.1" />
    </>
  ),
  flyer: (
    <>
      <path fill="#e8e2ee" d="M36 6l50 6-8 64-50-6z" />
      <path fill="#c9bfd6" d="M44 16l32 4-1 12-33-4z" />
      <path d="M41 38l32 4M40 46l32 4M39 54l20 2" />
      <path fill="#e8e2ee" d="M74 62l5 1-1 13-14-2z" />
    </>
  ),
}
