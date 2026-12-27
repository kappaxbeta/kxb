import type { ReactNode } from 'react'
import { PAINT } from '../ink'

export const SORRY_EMBLEMS: Record<string, ReactNode> = {
  'participation-trophy': (
    <>
      <path fill="none" strokeWidth={5} d="M40 16c-18-2-16 22 4 22M80 16c18-2 16 22-4 22" />
      <path fill={PAINT.gold} d="M38 8h44c0 26-6 38-22 38S38 34 38 8z" />
      <path fill={PAINT.gold} d="M55 46h10v10H55z" />
      <path fill={PAINT.violet} d="M42 56h36v16H42z" />
      <path d="M52 22c2 3 5 3 7 0M63 22c2 3 5 3 7 0M55 34c3-3 9-3 12 0" />
      <path d="M50 64h20" />
    </>
  ),
  'sympathy-card': (
    <>
      <path fill={PAINT.pink} d="M18 20l40-10v56L18 74z" />
      <path fill={PAINT.pearl} d="M58 10l44 10v54L58 66z" />
      <path fill={PAINT.gold} d="M38 52c-13-9-12-21-4-21 3 0 4 2 4 4 0-2 1-4 4-5 8 0 9 13-4 22z" />
      <path d="M66 26l26 6M66 36l26 6M66 46l16 4" />
    </>
  ),
  'fruit-basket': (
    <>
      <path strokeWidth={4} d="M30 44C30 0 90 0 90 44" />
      <circle cx="44" cy="36" r="12" fill={PAINT.pink} />
      <circle cx="76" cy="36" r="12" fill={PAINT.gold} />
      <circle cx="60" cy="30" r="13" fill={PAINT.mint} />
      <path d="M60 17c0-4 3-6 6-6" />
      <path fill={PAINT.sunset} d="M22 44h76l-9 30H31z" />
      <path d="M26 56h68M46 44l5 30M74 44l-5 30M60 44v30" />
    </>
  ),
  'there-there': (
    <>
      <path fill={PAINT.violet} d="M20 76c0-26 14-36 32-36s32 10 32 36z" />
      <circle cx="52" cy="28" r="15" fill={PAINT.pearl} />
      <path d="M45 28c1 2 4 2 5 0M54 28c1 2 4 2 5 0M49 36c2-2 5-2 7 0" />
      <path fill={PAINT.aqua} d="M106 30L82 44c-6-3-14 0-18 6-2 4 2 6 5 4l5-3c-3 5 0 7 4 5 0 4 4 5 8 3l22-9z" />
      <path strokeWidth={3} d="M66 34l-3-6M75 32v-7" />
    </>
  ),
  'sob-story': (
    <>
      <path fill={PAINT.pearl} d="M60 22c-10-10-30-10-44-6v48c14-4 34-4 44 6 10-10 30-10 44-6V16c-14-4-34-4-44 6z" />
      <path d="M60 22v48M26 28c8-2 16-1 24 2M26 40c8-2 16-1 24 2M94 28c-8-2-16-1-24 2" />
      <path fill={PAINT.aqua} d="M82 38c9 13 9 20 0 20s-9-7 0-20z" />
      <path fill={PAINT.aqua} d="M34 50c5 7 5 11 0 11s-5-4 0-11z" />
    </>
  ),
  'crocodile-tears': (
    <>
      <path fill={PAINT.mint} d="M10 46c0-12 14-16 26-16 2-12 18-12 20-1l48 8c8 2 6 12-1 12H60v5h38c7 1 6 10-2 10H36c-16 0-26-6-26-18z" />
      <path fill="#fff" strokeWidth={2} d="M62 49l4 6 4-6M74 49l4 6 4-6M86 49l4 6 4-6" />
      <circle cx="46" cy="30" r="5" fill="#fff" />
      <path strokeWidth={4} d="M47 30v.1M97 40v.1" />
      <path fill={PAINT.aqua} d="M38 42c6 9 6 14 0 14s-6-5 0-14zM26 58c5 8 5 12 0 12s-5-4 0-12z" />
    </>
  ),
  'pat-on-the-head': (
    <>
      <path fill={PAINT.gold} d="M34 76c-4-34 10-42 26-42s30 8 26 42z" />
      <path strokeWidth={3} d="M48 54c2 3 6 3 8 0M64 54c2 3 6 3 8 0M56 67c3-3 7-3 10 0" />
      <path fill={PAINT.pink} d="M26 22c14-12 50-16 64-4 6 6 2 12-4 10-16-4-36-2-50 4-8 3-15-5-10-10z" />
      <path d="M52 16l2 8M64 14l1 8M76 15l-1 8" />
      <path strokeWidth={3} d="M20 40l-8 3M100 38l8 3" />
    </>
  ),
}
