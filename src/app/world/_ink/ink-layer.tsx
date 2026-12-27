'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { InkLabels } from '@/app/world/_ink/labels'
import {
  BURST,
  borrowedBurst,
  dragInk,
  finishStroke,
  freshInk,
  type InkState,
  liftInk,
  paintFrame,
  pressInk,
  retune,
  takeNote,
  wipeInk,
} from '@/app/world/_ink/ink-sheet'
import { createNeon } from '@/app/world/_ink/neon'
import type { Pt } from '@/app/world/_ink/points'
import { Spellbook } from '@/app/world/_ink/spellbook'
import type { Word } from '@/app/world/_ink/words'

/**
 * The pen: a sheet of glass over the room that you can write on.
 *
 * Three things meet here and nothing else does - the finger (pointer events),
 * the light (`neon.ts`) and the meaning (`spell.ts`). Each of those is a file
 * of its own because each is testable or lookable-at on its own; this is the
 * part that owns the frame loop and the lifetimes, which can only be judged by
 * using it.
 *
 * The layer sits *under* the thumb buttons (z-10 against their z-20) on
 * purpose. Drawing must not cost you the pen button that puts the pen away,
 * and on a phone the other hand is usually still on the stick - so you can
 * walk while you write, which is most of the fun.
 *
 * It also comes up uninvited. A word somebody else wrote arrives as `incoming`
 * and plays here whether or not this player has a pen out, because that is what
 * a shout *is*: see the note on `shown`.
 *
 * Everything that changes between frames lives in one plain object made once
 * with `useState`, and every function that touches it is module-level and takes
 * it as an argument. That is not a style preference: this repo lints with the
 * React Compiler rules, where a ref read from anything the compiler believes is
 * render is an error - and a frame loop is nothing but mutable state read from
 * a closure.
 */

/** Where the book is remembered, so it opens itself exactly once per browser. */
const SEEN = 'kxb.ink.seen'

/** A word somebody else wrote, arriving from the room. */
export interface Incoming {
  word: Word
  /** Who sent it, for the line under it. */
  from?: string
  /** When it arrived. A new value is a new burst, so it must actually change. */
  at: number
}

export function InkLayer({
  active,
  onWord,
  labels,
  spells,
  incoming,
  keep = false,
  onNote,
  className,
}: {
  /** Whether the pen is out. Nothing is captured while it is not. */
  active: boolean
  /** A word, the moment the ink spells one. */
  onWord: (word: Word) => void
  labels: InkLabels
  /**
   * The words this surface understands, and the ones the book lists. Every
   * word when left out - which is what the workbench page wants and what a room
   * with nothing switched off gets.
   */
  spells?: readonly Word[]
  /** A word somebody else wrote. Plays here whether or not the pen is out. */
  incoming?: Incoming
  /**
   * Whether the ink stays put.
   *
   * False everywhere a room is being played in: strokes fade, which is what
   * keeps a world from filling up with everybody's leftovers. True on a slate
   * somebody is writing a note on, where the ink *is* the thing being made.
   */
  keep?: boolean
  /**
   * The drawing, after every stroke, written down for keeping. See `note.ts`.
   *
   * Called with null when there is nothing worth keeping, so a caller can turn
   * its own "attach" button off without inspecting the string.
   */
  onNote?: (note: string | null) => void
  /**
   * Extra classes for the glass itself - in practice the corner radius of the
   * scene it covers. Ink drawn near an edge, and every ring the magic throws,
   * would otherwise paint over a rounded frame's cut corners.
   */
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [ink] = useState<InkState>(() => freshInk(spells))
  const [book, setBook] = useState(false)

  // A room that changes what it understands - a lounge going into battle -
  // gets a reader that understands the same. See `retune`.
  useEffect(() => {
    retune(ink, spells)
  }, [ink, spells])

  /**
   * The arrival being played right now, or 0.
   *
   * A shout has to draw itself on the screens of people who never took a pen
   * out, so the whole layer mounts for the length of one burst and then goes
   * away again. Keyed on the arrival's own timestamp rather than a boolean,
   * because two shouts in a row are two bursts and a boolean would be true
   * both times.
   */
  const [shown, setShown] = useState(0)

  const arrivedAt = incoming?.at ?? 0
  useEffect(() => {
    if (!arrivedAt) return
    setShown(arrivedAt)
    const timer = setTimeout(() => setShown(0), BURST * 1000 + 400)
    return () => clearTimeout(timer)
  }, [arrivedAt])

  const live = active || shown !== 0

  /*
    The callback kept in a ref and written from an effect.

    The effect below owns a WebGL context and a frame loop, and the scene that
    passes `onWord` re-renders whenever anything in the room moves. Depending on
    it directly would tear the context down and build it again several times a
    second.
  */
  const said = useRef(onWord)
  useEffect(() => {
    said.current = onWord
  }, [onWord])

  // The same arrangement for the note, and for the same reason.
  const noted = useRef(onNote)
  useEffect(() => {
    noted.current = onNote
  }, [onNote])

  useEffect(() => {
    if (!live) return

    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return

    /*
      A mouse cannot draw while it is being used to look around, and in this
      room it usually is. Letting the lock stand would mean the first stroke
      landing wherever the camera happened to leave the cursor.
    */
    if (active && document.pointerLockElement) document.exitPointerLock()

    const neon = createNeon(canvas)
    if (!neon) return

    const size = () => {
      const box = parent.getBoundingClientRect()
      neon.resize(box.width, box.height, Math.min(window.devicePixelRatio || 1, 2))
    }
    size()
    const observer = new ResizeObserver(size)
    observer.observe(parent)

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let frame = requestAnimationFrame(function tick(now: number) {
      frame = requestAnimationFrame(tick)
      paintFrame(ink, neon, now, calm, keep)
    })

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      neon.destroy()
      wipeInk(ink)
    }
  }, [live, active, ink, keep])

  /**
   * The arrival itself, set off once the canvas it needs exists.
   *
   * Declared after the effect that builds the renderer, which is what makes
   * the canvas measurable here on the same commit the layer mounted on.
   */
  useEffect(() => {
    if (!shown || !incoming) return
    const canvas = canvasRef.current
    if (!canvas) return
    const box = canvas.getBoundingClientRect()
    ink.burst = borrowedBurst(incoming.word, box, performance.now())
    // `incoming` is a fresh object every render of the scene above; the
    // timestamp is the part that means anything.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, ink])

  /**
   * The book, once, on the first time anybody here takes the pen out.
   *
   * A pen with no button on it is a feature nobody discovers, and a panel that
   * opens every time is one everybody learns to dismiss. Storage can be denied
   * outright in a locked-down browser, and this is not worth a crash: if the
   * remembering fails, the book simply opens again next time.
   */
  useEffect(() => {
    if (!active) return
    try {
      if (localStorage.getItem(SEEN)) return
      localStorage.setItem(SEEN, '1')
    } catch {
      return
    }
    setBook(true)
  }, [active])

  const point = useCallback((event: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }, [])

  if (!live) return null

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        // `touch-none` is what stops the browser scrolling the page instead of
        // giving us the drag, and z-10 is what keeps the thumb buttons above.
        // With the pen away this is a picture playing over the room, and it
        // must not eat the taps meant for the room.
        className={`absolute inset-0 z-10 h-full w-full touch-none ${
          active ? 'cursor-crosshair' : 'pointer-events-none'
        } ${className ?? ''}`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          pressInk(ink, point(event), event.timeStamp)
        }}
        onPointerMove={(event) =>
          dragInk(ink, event.nativeEvent, event.currentTarget.getBoundingClientRect())
        }
        onPointerUp={(event) => {
          liftInk(ink)
          event.currentTarget.releasePointerCapture(event.pointerId)
          const word = finishStroke(ink, performance.now(), keep)
          if (word) said.current(word)
          if (!noted.current) return
          const box = event.currentTarget.getBoundingClientRect()
          noted.current(takeNote(ink, { width: box.width, height: box.height }))
        }}
        onPointerCancel={() => liftInk(ink)}
      />

      {/*
        The hint is the book's own button.

        One control rather than two: the line that says what to draw is exactly
        where somebody looks when they do not know what to draw, so it is the
        thing to make pressable. It sits above the ink but is a small target in
        the middle of the top edge, which is nowhere anybody writes. Hidden
        while somebody else's word is playing over a room this player is not
        drawing in.
      */}
      {active && (
        <button
          type="button"
          onClick={() => setBook(true)}
          className="hud-ink-hint absolute left-1/2 top-[calc(var(--hud-edge-top)+0.25rem)] z-20 -translate-x-1/2"
        >
          {labels.hint}
        </button>
      )}

      {/* Who did that. Without it a room full of people flashing colours at
          each other is a room where nobody knows who to thank. */}
      {shown !== 0 && incoming?.from && (
        <p className="hud-ink-hint pointer-events-none absolute left-1/2 top-[calc(var(--hud-edge-top)+2.5rem)] z-20 -translate-x-1/2">
          {labels.from.replace('{name}', incoming.from)}
        </p>
      )}

      {book && <Spellbook labels={labels} spells={spells} onClose={() => setBook(false)} />}
    </>
  )
}
