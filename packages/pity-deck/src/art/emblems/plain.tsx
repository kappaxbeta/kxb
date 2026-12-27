import type { ReactNode } from 'react'
import { PAINT } from '../ink'

export const PLAIN_EMBLEMS: Record<string, ReactNode> = {
  elbow: (
    <>
      <path fill={PAINT.violet} d="M22 14l22-4 6 30 32 2c8 1 10 14 1 16l-42 8c-9 1-14-3-15-11z" />
      <path d="M50 40c-4 3-6 7-6 12" />
      <path strokeWidth={3} d="M26 72l-8 4M18 60l-9 1M96 36l9-5M98 52l11 2" />
    </>
  ),
  'double-tap': (
    <>
      <path fill={PAINT.pink} d="M44 56C22 42 22 20 36 20c5 0 8 4 8 7 0-3 3-7 8-7 14 0 14 22-8 36z" />
      <path fill={PAINT.gold} d="M80 68C62 57 62 38 73 38c4 0 7 3 7 6 0-3 3-6 7-6 11 0 11 19-7 30z" />
      <path strokeWidth={3} d="M66 16l5-7M76 22l9-5M18 62l-8 5" />
    </>
  ),
  umbrella: (
    <>
      <path fill={PAINT.sunset} d="M16 42C18 6 102 6 104 42c-6-7-16-7-22 0-6-8-16-8-22 0-6-8-16-8-22 0-6-7-16-7-22 0z" />
      <path d="M60 15c-14 6-20 16-22 27M60 15c14 6 20 16 22 27M60 8v7" />
      <path strokeWidth={3.6} d="M60 42v24c0 8-12 8-12 0" />
    </>
  ),
  'second-wind': (
    <>
      <path strokeWidth={9} stroke="#1c0f3d" d="M16 32h56c14 0 14-18 2-18-7 0-9 7-4 10M16 48h74c14 0 15 20 1 20-8 0-9-8-4-11M16 63h38" />
      <path strokeWidth={4} stroke="#8dffd8" d="M16 32h56c14 0 14-18 2-18-7 0-9 7-4 10M16 48h74c14 0 15 20 1 20-8 0-9-8-4-11M16 63h38" />
    </>
  ),
  'loud-shirt': (
    <>
      <path fill={PAINT.aqua} d="M42 10l-26 12 8 20 12-4v34h48V38l12 4 8-20-26-12c-4 9-32 9-36 0z" />
      <path fill={PAINT.pink} d="M50 48c-5-4 0-12 6-8 3 3-1 6-3 9-2 4 1 8 6 6M74 34c5-3 9 4 4 7-4 2-7 5-5 9" />
      <path fill={PAINT.gold} d="M68 60l4-6 4 6-4 5zM44 28l4-5 4 5-4 5z" strokeWidth={2} />
    </>
  ),
  'dial-tone': (
    <>
      <path fill={PAINT.dark} d="M18 26c0-14 84-14 84 0v10c0 4-20 4-20 0v-6H38v6c0 4-20 4-20 0z" />
      <path fill={PAINT.pink} d="M34 72c0-22 10-34 26-34s26 12 26 34z" />
      <circle cx="60" cy="56" r="11" fill={PAINT.pearl} />
      <path strokeWidth={3} d="M60 49v.1M67 56v.1M60 63v.1M53 56v.1" />
    </>
  ),
  'puppy-eyes': (
    <>
      <circle cx="38" cy="42" r="23" fill={PAINT.dark} />
      <circle cx="82" cy="42" r="23" fill={PAINT.dark} />
      <g stroke="none" fill="#fff">
        <circle cx="30" cy="33" r="7.5" />
        <circle cx="74" cy="33" r="7.5" />
        <circle cx="45" cy="50" r="4" />
        <circle cx="89" cy="50" r="4" />
      </g>
      <path strokeWidth={3.6} d="M14 20c6-7 12-9 20-10M106 20c-6-7-12-9-20-10" />
      <path fill={PAINT.aqua} d="M99 62c5 7 5 12 0 12s-5-5 0-12z" />
    </>
  ),
  'slow-clap': (
    <>
      <path fill={PAINT.gold} transform="translate(-8 0)" d="M30 70l-8-36c-1-5 5-6 7-1l5 15 1-30c0-5 7-5 7 0l3 24 6-22c2-5 8-3 7 2l-4 24 8-8c4-3 8 1 5 5L52 70z" />
      <g transform="translate(124 6) scale(-.92 .92)">
        <path fill={PAINT.pink} d="M30 70l-8-36c-1-5 5-6 7-1l5 15 1-30c0-5 7-5 7 0l3 24 6-22c2-5 8-3 7 2l-4 24 8-8c4-3 8 1 5 5L52 70z" />
      </g>
      <path strokeWidth={3} d="M60 16V6M50 14l-5-8M70 14l5-8" />
    </>
  ),
  'energy-drink': (
    <>
      <path fill={PAINT.violet} d="M42 16l4-6h28l4 6v50l-4 6H46l-4-6z" />
      <path fill={PAINT.chrome} d="M46 10h28l-2-4H48z" />
      <path fill={PAINT.gold} d="M64 20L48 43h10l-4 20 18-26H61z" />
      <path strokeWidth={3} d="M30 26l-10-5M28 42H16M90 26l10-5M92 42h12" />
    </>
  ),
  'small-talk': (
    <>
      <path fill={PAINT.pearl} d="M12 12h58v30H36L24 54V42H12z" />
      <path fill={PAINT.mint} d="M52 34h56v28h-8v12L88 62H52z" />
      <path strokeWidth={4} d="M26 27v.1M40 27v.1M54 27v.1" />
      <path d="M64 44h32M64 52h20" />
    </>
  ),
  'folding-chair': (
    <>
      <path fill={PAINT.chrome} d="M38 6h38l-5 30H33z" />
      <path fill={PAINT.aqua} d="M30 40h50l6 9H26z" />
      <path strokeWidth={4.4} d="M34 48l38 26M78 48L38 74M33 36l-1 5M71 36l1 5" />
    </>
  ),
  overtime: (
    <>
      <circle cx="60" cy="42" r="30" fill={PAINT.pearl} />
      <path fill={PAINT.pink} d="M60 42V12a30 30 0 0 1 28 40z" />
      <path strokeWidth={4} d="M60 42V22M60 42l16 6" />
      <path d="M60 15v3M60 66v3M33 42h3M84 42h3" />
      <path fill={PAINT.gold} d="M34 16c-6-8-18-1-14 8zM86 16c6-8 18-1 14 8z" />
    </>
  ),
  'pep-talk': (
    <>
      <path fill={PAINT.gold} d="M26 32l48-20v52L26 46c-10 0-10-14 0-14z" />
      <path fill={PAINT.pink} d="M36 50l6 20h11l-5-15z" />
      <path strokeWidth={3} d="M84 26l12-8M87 38h16M84 50l12 8" />
    </>
  ),
  'elevator-music': (
    <>
      <rect x="28" y="8" width="64" height="66" rx="3" fill={PAINT.chrome} />
      <path fill={PAINT.dark} d="M38 18h20v56H38zM62 18h20v56H62z" />
      <path fill={PAINT.gold} d="M52 58V36l18-4v22" strokeWidth={3} />
      <circle cx="48" cy="58" r="5" fill={PAINT.gold} />
      <circle cx="66" cy="54" r="5" fill={PAINT.gold} />
    </>
  ),
}
