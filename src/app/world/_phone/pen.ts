import {
  BURST,
  borrowedBurst,
  dragInk,
  finishStroke,
  freshInk,
  liftInk,
  paintFrame,
  pressInk,
  retune,
  wipeInk,
} from '@/app/world/_ink/ink-sheet'
import { createNeon, type Neon } from '@/app/world/_ink/neon'
import type { Word } from '@/app/world/_ink/words'

/**
 * `<InkLayer>` without React: the same ink, driven by the phone's page.
 *
 * The canvas exists only while there is something to draw - the pen is out, or
 * somebody's shout is going off - because it is a second WebGL context beside
 * the world's, and a phone notices one it is not using.
 */
export interface Pen {
  /** Take it out, reading these words. */
  open: (words: readonly Word[]) => void
  /** Put it away. */
  close: () => void
  /** Somebody else's word, going off in the middle of the glass. */
  play: (word: Word) => void
}

export function createPen(onWord: (word: Word) => void): Pen {
  const ink = freshInk(undefined)
  let glass: { canvas: HTMLCanvasElement; neon: Neon } | null = null
  let writing = false
  let playing: ReturnType<typeof setTimeout> | null = null
  let frame = 0

  const box = () => ({ width: window.innerWidth, height: window.innerHeight })

  const size = () => {
    const { width, height } = box()
    glass?.neon.resize(width, height, Math.min(window.devicePixelRatio || 1, 2))
  }

  const show = () => {
    if (!glass) {
      const canvas = document.createElement('canvas')
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:10;touch-action:none'
      document.body.append(canvas)
      const neon = createNeon(canvas)
      if (!neon) {
        canvas.remove()
        return
      }
      glass = { canvas, neon }
      listen(canvas)
      size()
      window.addEventListener('resize', size)
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const tick = (now: number) => {
        frame = requestAnimationFrame(tick)
        paintFrame(ink, neon, now, calm, false)
      }
      frame = requestAnimationFrame(tick)
    }
    // With the pen away it is a picture over the room, and must not eat its taps.
    glass.canvas.style.pointerEvents = writing ? 'auto' : 'none'
  }

  const settle = () => {
    if (!glass) return
    if (writing || playing) return show()
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', size)
    glass.neon.destroy()
    glass.canvas.remove()
    glass = null
    wipeInk(ink)
  }

  const listen = (canvas: HTMLCanvasElement) => {
    const whole = { left: 0, top: 0 }
    let finger: number | null = null
    canvas.addEventListener('pointerdown', (event) => {
      if (finger !== null) return
      finger = event.pointerId
      canvas.setPointerCapture(event.pointerId)
      pressInk(ink, { x: event.clientX, y: event.clientY }, event.timeStamp)
    })
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerId === finger) dragInk(ink, event, whole)
    })
    canvas.addEventListener('pointerup', (event) => {
      if (event.pointerId !== finger) return
      finger = null
      liftInk(ink)
      const word = finishStroke(ink, performance.now(), false)
      if (word) onWord(word)
    })
    canvas.addEventListener('pointercancel', () => {
      finger = null
      liftInk(ink)
    })
  }

  return {
    open(words) {
      retune(ink, words)
      writing = true
      show()
    },
    close() {
      writing = false
      settle()
    },
    play(word) {
      if (playing) clearTimeout(playing)
      playing = setTimeout(() => {
        playing = null
        settle()
      }, BURST * 1000 + 400)
      show()
      ink.burst = borrowedBurst(word, box(), performance.now())
    },
  }
}
