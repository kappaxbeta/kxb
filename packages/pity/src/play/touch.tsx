'use client'

import type { Held, Pad, Press } from './pad'
import type { Words } from './words'

/**
 * The same pad, under two thumbs. Shown where the pointer is a finger, and
 * wherever the game is narrow - a small window has no room to list the keys.
 *
 * Left thumb moves, right thumb turns and drops. Everything acts on the way
 * *down*, and a held button keeps its pointer - a thumb that slides off would
 * otherwise never let go, and the piece would run to the wall by itself.
 */

const LOOK =
  'flex h-16 min-w-0 flex-1 select-none flex-col items-center justify-center gap-0.5 rounded-xl bg-linear-to-b from-white/25 to-white/8 text-xl leading-none text-white ' +
  'touch-none shadow-[inset_0_1px_0_rgb(255_255_255/0.45)] active:brightness-150'

export function Touch({ pad, words }: { pad: Pad; words: Words['pad'] }) {
  const held = (key: Held, mark: string) => (
    <button
      type="button"
      aria-label={words[key]}
      className={LOOK}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        pad.hold(key, true)
      }}
      onLostPointerCapture={() => pad.hold(key, false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {mark}
    </button>
  )
  /** With its name on it: an arrow explains itself, and two arrows do not. */
  const pressed = (key: Extract<Press, 'cw' | 'drop' | 'hold'>, mark: string) => (
    <button
      type="button"
      className={LOOK}
      onPointerDown={() => pad.press(key)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span aria-hidden>{mark}</span>
      <span className="text-[11px] font-semibold">{words[key]}</span>
    </button>
  )

  return (
    <div className="flex w-full max-w-md shrink-0 gap-1.5 @lg:pointer-fine:hidden">
      {held('left', '←')}
      {held('down', '↓')}
      {held('right', '→')}
      {pressed('hold', '⇄')}
      {pressed('drop', '⤓')}
      {pressed('cw', '↻')}
    </div>
  )
}
