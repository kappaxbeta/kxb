import type { ReactNode } from 'react'
import { PAINT } from '../ink'

export const HEARTBROKEN_EMBLEMS: Record<string, ReactNode> = {
  'plot-armor': (
    <>
      <path fill={PAINT.chrome} d="M60 4c12 8 26 10 36 9 2 30-8 52-36 63C32 65 22 43 24 13c10 1 24-1 36-9z" />
      <path fill={PAINT.pearl} d="M60 16c8 5 16 7 24 7 0 20-8 34-24 42-16-8-24-22-24-42 8 0 16-2 24-7z" />
      <path d="M46 32h28M46 40h28M50 48h16" />
      <path strokeWidth={3} d="M12 18l6 6M108 18l-6 6M10 44h8M110 44h-8" />
    </>
  ),
  'deus-ex': (
    <>
      <path fill={PAINT.gold} d="M46 30h28l22 48H24z" stroke="none" opacity=".75" />
      <path fill={PAINT.pearl} d="M28 32c-14 0-14-17-1-17 2-12 20-14 25-5 8-8 25-4 25 6 14-2 18 16 5 16z" />
      <path fill={PAINT.pink} d="M52 32h16v16l5-4c4-2 7 2 4 5L64 66H50L38 52c-3-4 1-7 5-5l9 6z" />
      <path d="M57 32v14M63 32v14" />
    </>
  ),
  'charity-match': (
    <>
      <path fill={PAINT.sunset} d="M26 24c0-14 22-18 28-6 12-4 20 6 16 18-2 10-10 18-20 18H36c-8 0-12-6-12-14-6-2-6-14 2-16z" />
      <path fill={PAINT.pearl} d="M34 54h20l2 16H34z" />
      <path d="M54 18c-4 6-10 8-16 6M34 62h21" />
      <path fill={PAINT.pink} d="M92 58C74 46 76 30 85 30c4 0 7 3 7 6 0-3 3-6 7-6 9 0 11 16-7 28z" />
      <path strokeWidth={3} d="M76 18l6-8M90 20V9M104 24l7-6" />
    </>
  ),
  'main-character': (
    <>
      <path fill={PAINT.gold} opacity=".7" stroke="none" d="M44 0h32l28 78H16z" />
      <path fill={PAINT.pink} d="M60 12l7 17 18 1-14 12 5 18-16-10-16 10 5-18-14-12 18-1z" />
      <path strokeWidth={3} d="M54 35v.1M66 35v.1M54 42c3 4 9 4 12 0" />
      <path fill={PAINT.dark} d="M30 74c0-6 60-6 60 0z" />
    </>
  ),
  'broken-heart': (
    <>
      <path fill={PAINT.pink} d="M58 74C14 50 14 10 40 10c10 0 16 6 17 12l-6 12 12 9-9 13z" />
      <path fill={PAINT.violet} d="M64 74c42-24 42-64 18-64-8 0-14 4-17 10l-5 14 12 9-9 13z" />
      <path strokeWidth={3} stroke="#8dffd8" d="M22 30l-8-5M18 46l-10 2M98 30l9-5M102 46l10 2M60 6V0" />
    </>
  ),
  refund: (
    <>
      <path fill={PAINT.pearl} d="M34 4h52v70l-8-6-9 6-9-6-9 6-9-6-8 6z" />
      <path d="M44 16h32M44 25h32M44 34h18" />
      <path fill={PAINT.mint} d="M76 40H58v-8L42 46l16 14v-8h26c6 0 6-12 0-12z" />
      <path strokeWidth={3} d="M22 24l-8-4M20 40H10M98 24l8-4M100 40h10" />
    </>
  ),
  'happy-ending': (
    <>
      <circle cx="60" cy="50" r="34" fill={PAINT.sunset} />
      <path fill={PAINT.violet} d="M4 54c18-8 38 6 56 0s38 6 56-2v26H4z" />
      <path fill={PAINT.pearl} d="M52 50l10-24 14 24zM46 52h36l-6 10H52z" />
      <path strokeWidth={3} d="M62 26v26" />
      <path stroke="#fff" d="M16 68h16M42 70h14M84 68h18" />
      <path d="M22 20c4-5 7-3 8 1 1-4 5-6 8-1M88 14c3-4 6-3 7 1 1-4 4-5 7-1" />
    </>
  ),
}
