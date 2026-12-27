import type { Neon } from '@/app/world/_ink/neon'
import { PALETTE } from '@/app/world/_ink/palette'
import type { Pt } from '@/app/world/_ink/points'
import type { Sample } from '@/app/world/_ink/samples'

/**
 * One frame of a word writing itself.
 *
 * Apart from `<GlyphDemo>` because the phone's book draws the same rows without
 * React (`_phone/book.ts`), and the two books should not be able to differ.
 */

/** Seconds: how long one stroke takes, the beat after it, the hold, the fade. */
const DRAW = 0.6
const GAP = 0.15
const HOLD = 1.1
const FADE = 0.45

/** When the word stands complete, for a reader who wants no animation. */
export const finished = (sample: Sample) => sample.strokes.length * (DRAW + GAP)

/** How long it takes to come round again. */
export const loopOf = (sample: Sample) => finished(sample) + HOLD + FADE

/** One frame of the loop, at `seconds` into it. */
export function playWord(neon: Neon, sample: Sample, size: { width: number; height: number }, seconds: number) {
  neon.begin()
  if (size.width === 0 || size.height === 0) return

  /*
    Letterboxed rather than stretched. The samples are real handwriting in real
    coordinates (see `samples.ts`), and a circle squashed to fit a wide card is
    a demonstration of a shape the recogniser would refuse.
  */
  const scale = Math.min(size.width / sample.box.width, size.height / sample.box.height) * 0.86
  const left = (size.width - sample.box.width * scale) / 2
  const top = (size.height - sample.box.height * scale) / 2
  const place = (point: Pt): Pt => ({ x: left + point.x * scale, y: top + point.y * scale })

  const written = finished(sample)
  const fading = Math.max(0, (seconds - written - HOLD) / FADE)
  const energy = Math.max(0, 1 - fading)
  if (energy === 0) return

  sample.strokes.forEach((stroke, index) => {
    const through = (seconds - index * (DRAW + GAP)) / DRAW
    if (through <= 0) return

    // The prefix of the stroke the hand has reached, which is the whole trick:
    // ink appears at the speed somebody would draw it.
    const upto = Math.max(2, Math.ceil(Math.min(through, 1) * stroke.length))
    const points = stroke.slice(0, upto).map(place)

    neon.draw({
      points,
      // No age: the book's ink does not rot while you are reading it.
      ages: points.map(() => 0),
      hue: PALETTE[(index + 1) % PALETTE.length],
      width: 2.2,
      energy,
      life: 1,
    })
  })
}
