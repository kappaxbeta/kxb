import type { ReactNode } from 'react'
import { PAINT } from '../ink'

export const SO_SORRY_EMBLEMS: Record<string, ReactNode> = {
  'rock-bottom': (
    <>
      <path fill={PAINT.violet} d="M4 6h34l-6 20 8 16-8 34H4zM116 6H82l6 20-8 16 8 34h28z" />
      <path fill={PAINT.gold} d="M36 76l6-14 18-4 16 5 8 13z" />
      <path fill={PAINT.pink} d="M50 58c-2-14 20-14 19 0-6 3-13 3-19 0z" />
      <path d="M55 50v.1M64 50v.1M57 56c2-2 4-2 5 0" strokeWidth={3} />
      <path strokeWidth={3} d="M60 8v18M54 20l6 8 6-8" />
    </>
  ),
  'victim-card': (
    <>
      <rect x="30" y="10" width="44" height="60" rx="5" fill={PAINT.violet} transform="rotate(-14 52 40)" />
      <rect x="44" y="8" width="46" height="62" rx="5" fill={PAINT.pearl} transform="rotate(8 67 39)" />
      <path fill={PAINT.pink} d="M66 56c-18-13-16-28-6-28 4 0 7 3 7 6 1-3 4-6 8-5 10 1 9 17-9 27z" />
      <path strokeWidth={3} d="M68 34l-5 8 8 3-5 9" />
    </>
  ),
  'guilt-trip': (
    <>
      <path strokeWidth={4} d="M48 22V12h24v10" />
      <rect x="20" y="22" width="80" height="48" rx="7" fill={PAINT.sunset} />
      <path d="M36 22v48M84 22v48" />
      <circle cx="60" cy="46" r="14" fill={PAINT.pearl} />
      <path strokeWidth={3} d="M54 43v.1M66 43v.1M55 53c3-4 7-4 10 0" />
      <path fill={PAINT.aqua} d="M90 58l16-4 4 14-16 4z" />
    </>
  ),
  'security-blanket': (
    <>
      <path fill={PAINT.aqua} d="M20 20c14-10 26 4 40-4s26-8 40 2l-6 50c-10-6-16 6-28 2S42 64 28 72z" />
      <path d="M40 16l2 50M62 15l1 54M82 13l-3 54M18 38c26-8 52 4 80-4M20 55c26-6 50 4 76-4" opacity=".55" />
      <path fill={PAINT.pink} d="M52 32h18v18H52z" />
      <path strokeWidth={2} strokeDasharray="3 3" d="M55 35h12v12H55z" />
    </>
  ),
  casserole: (
    <>
      <path fill={PAINT.pink} d="M22 42h76v18c0 8-6 12-14 12H36c-8 0-14-4-14-12z" />
      <path fill={PAINT.pink} d="M22 46H10v10h12M98 46h12v10H98" />
      <path fill={PAINT.gold} d="M18 42c4-14 80-14 84 0z" />
      <circle cx="60" cy="28" r="5" fill={PAINT.chrome} />
      <path strokeWidth={3} d="M42 22c-5-6 4-8 0-15M78 22c-5-6 4-8 0-15" />
      <path fill={PAINT.pearl} d="M60 66c-9-6-8-14-3-14 2 0 3 1 3 3 0-2 1-3 3-3 5 0 6 8-3 14z" />
    </>
  ),
  'group-hug': (
    <>
      <circle cx="32" cy="28" r="12" fill={PAINT.gold} />
      <circle cx="88" cy="28" r="12" fill={PAINT.mint} />
      <path fill={PAINT.gold} d="M12 76c0-22 8-34 22-34s18 10 18 34z" />
      <path fill={PAINT.mint} d="M108 76c0-22-8-34-22-34S68 52 68 76z" />
      <circle cx="60" cy="34" r="13" fill={PAINT.pearl} />
      <path fill={PAINT.violet} d="M40 76c0-20 8-28 20-28s20 8 20 28z" />
      <path strokeWidth={6} d="M22 54c22 14 54 14 76 0" />
      <path strokeWidth={2.6} stroke="#ffd0ea" d="M22 54c22 14 54 14 76 0" />
      <path d="M53 33h5M63 33h5M57 41h6" />
    </>
  ),
  'broken-record': (
    <>
      <path fill={PAINT.dark} d="M56 6a34 34 0 0 0-8 67l8-20-8-10 12-14-8-10z" />
      <path fill={PAINT.dark} d="M66 7a34 34 0 0 1-6 68l6-18-7-11 12-14-9-12z" />
      <path stroke="#ff9bd0" strokeWidth={1.6} d="M44 20a24 24 0 0 0-3 40M80 22a24 24 0 0 1-4 38M50 28a14 14 0 0 0-4 24M74 30a15 15 0 0 1-4 22" />
      <path fill={PAINT.pink} strokeWidth={2} d="M66 32c8 4 9 12 3 18l-9-5 9-9z" />
      <path strokeWidth={3} d="M12 22v18M18 18v14M108 44v18M102 50v14" />
    </>
  ),
  'whip-round': (
    <>
      <path fill={PAINT.violet} d="M24 38h72c-2 20-8 34-14 34H38c-6 0-12-14-14-34z" />
      <path fill={PAINT.dark} d="M16 38c0-10 88-10 88 0s-88 10-88 0z" />
      <path stroke="#ff9bd0" strokeWidth={4} d="M28 54c18 6 46 6 64 0" />
      <circle cx="46" cy="22" r="8" fill={PAINT.gold} />
      <circle cx="66" cy="14" r="8" fill={PAINT.gold} />
      <circle cx="82" cy="26" r="7" fill={PAINT.gold} />
      <path d="M46 18v8M66 10v8M82 23v6" />
    </>
  ),
}
