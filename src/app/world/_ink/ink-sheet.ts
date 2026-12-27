import type { Neon } from '@/app/world/_ink/neon'
import { PALETTE, ringsFor } from '@/app/world/_ink/palette'
import type { Pt } from '@/app/world/_ink/points'
import { sampleFor } from '@/app/world/_ink/samples'
import { createReader, type Reader } from '@/app/world/_ink/spell'
import type { Word } from '@/app/world/_ink/words'
import { writeNote } from '@/domain/ink/note'

/**
 * The ink itself: what is on the glass, how it ages, and what a word does to it.
 *
 * Apart from `ink-layer.tsx` because it has two drivers. The layer runs it from
 * React over a room; the phone's world page runs it from a plain script
 * (`world/_phone/pen.ts`), and it is the same ink in both.
 *
 * Everything that changes between frames lives in one plain object, and every
 * function here takes it as an argument - see the note in the layer.
 */

/** How long a stroke stays on the glass, in seconds. */
const LIFE = 2.6

/** Half-width of the filament, in CSS pixels. */
const WIDTH = 3

/** How long the magic takes, in seconds. */
export const BURST = 0.9

interface Live {
  points: Pt[]
  /** When each point was drawn, in `performance.now()` milliseconds. */
  times: number[]
  hue: number
  /** Whether the finger is still down on it. */
  drawing: boolean
  /** The event timestamp of the last sample taken in. See `onPointerMove`. */
  mark: number
}

interface Burst {
  strokes: Live[]
  origin: Pt
  hues: number[]
  start: number
}

export interface InkState {
  strokes: Live[]
  burst: Burst | null
  reader: Reader
  /** Which colour the next stroke gets. See `palette.ts`. */
  hue: number
}

/** A clean sheet, reading the words this surface understands. */
export function freshInk(allowed: readonly Word[] | undefined): InkState {
  return { strokes: [], burst: null, reader: createReader({ allowed }), hue: 0 }
}

/**
 * Hand the reader a new vocabulary.
 *
 * Out here rather than inline in the effect for the reason every mutation in
 * this file is: `ink` is made by a hook, and a hook body may not write to it.
 *
 * It matters because a room's vocabulary is not fixed. Flipping a lounge into
 * battle adds the beam, and a reader built once on mount would go on refusing
 * the word the book had started offering.
 */
export function retune(ink: InkState, allowed: readonly Word[] | undefined) {
  ink.reader = createReader({ allowed })
}

/** A circle as a stroke, for the shockwave the magic throws off. */
function ring(origin: Pt, radius: number, points = 96): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * Math.PI * 2
    out.push({ x: origin.x + Math.cos(angle) * radius, y: origin.y + Math.sin(angle) * radius })
  }
  return out
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** The middle of the ink on screen, for the burst to fly out of. */
function middleOf(group: Live[]): Pt {
  let x = 0
  let y = 0
  let count = 0
  for (const stroke of group) {
    for (const point of stroke.points) {
      x += point.x
      y += point.y
      count++
    }
  }
  return count ? { x: x / count, y: y / count } : { x: 0, y: 0 }
}

/** One frame: the live ink, then whatever the magic is doing over it. */
export function paintFrame(ink: InkState, neon: Neon, now: number, calm: boolean, keep: boolean) {
  neon.begin()

  for (const stroke of ink.strokes) {
    neon.draw({
      points: stroke.points,
      /*
        Ink written to be kept does not age. Everywhere else a stroke fades from
        its tail within a couple of seconds, which is what makes the pen feel
        like light rather than paint; on a slate somebody is composing a note on,
        the same behaviour would rub out what they had written while they
        thought about the next word.
      */
      ages: keep ? stroke.times.map(() => 0) : stroke.times.map((at) => (now - at) / 1000),
      hue: stroke.hue,
      width: WIDTH,
      energy: 1,
      life: LIFE,
    })
  }

  // Ink nobody can see any more is ink nobody should be paying for.
  if (!keep) {
    ink.strokes = ink.strokes.filter(
      (stroke) => stroke.drawing || now - stroke.times[stroke.times.length - 1] < LIFE * 1000,
    )
  }

  const going = ink.burst
  if (!going) return

  const through = (now - going.start) / 1000 / BURST
  if (through >= 1) {
    ink.burst = null
    return
  }

  const eased = easeOut(through)
  const left = 1 - through

  /*
    The letters you wrote are what explodes.

    Nothing new is drawn for the magic except the rings: your own strokes fly
    outwards from their middle, fattening and burning out. That is the whole
    difference between "a word was recognised" and "the thing I drew did that".
  */
  for (const stroke of going.strokes) {
    neon.draw({
      points: stroke.points,
      ages: stroke.times.map(() => 0),
      hue: stroke.hue,
      width: WIDTH * (1 + eased * 1.6),
      energy: 2.6 * left * left,
      life: LIFE,
      scale: 1 + eased * 2.4,
      origin: going.origin,
    })
  }

  going.hues.forEach((hue, index) => {
    // Staggered, so the rings read as one wave going out rather than as a
    // single fat circle with a colour fringe.
    const lag = index * 0.1
    const ripple = (through - lag) / (1 - lag)
    if (ripple <= 0) return
    neon.draw({
      points: ring(going.origin, 40 + easeOut(ripple) * 520),
      ages: new Array(97).fill(0),
      hue,
      width: WIDTH * 1.4 * (1 - ripple),
      energy: 1.8 * (1 - ripple),
      life: LIFE,
      taper: false,
    })
  })

  /*
    A wash, not a camera flash. This lands over a room somebody is playing in,
    and additive light at the strength that looks right on a black probe page
    turns the whole world one colour for a beat.
  */
  neon.flash((calm ? 0.07 : 0.2) * Math.pow(left, 4), going.hues[0])
}

/**
 * The finger has left the glass: read what is written, and set it off if it is
 * a word.
 *
 * Every stroke on the glass goes into the burst, not only the ones that spelled
 * the word. Half a discarded letter left hanging in the air beside an explosion
 * is the sort of detail that reads as a bug.
 */
export function finishStroke(ink: InkState, now: number, keep: boolean): Word | null {
  const last = ink.strokes[ink.strokes.length - 1]
  if (!last || last.points.length < 2) return null

  const word = ink.reader.add(last.points, now)
  if (!word) return null

  // A slate keeps what was written, so a word recognised on it must not blow
  // the drawing up - see `keep`. Reading it is still useful: a scene may want
  // to know, and a slate simply passes no words it cares about.
  if (keep) return word

  ink.burst = {
    strokes: ink.strokes,
    origin: middleOf(ink.strokes),
    hues: ringsFor(word),
    start: now,
  }
  ink.strokes = []
  return word
}

/** The ink on the glass, written down. Null when there is nothing worth keeping. */
export function takeNote(ink: InkState, box: { width: number; height: number }): string | null {
  return writeNote(ink.strokes, box)
}

/**
 * Somebody else's word, drawn in the middle of your screen and set off.
 *
 * The sender's actual handwriting is not on the wire and should not be: it is
 * a word, not a drawing, and shipping a few hundred points across a presence
 * channel to make somebody else's wobble authentic would be paying real
 * bandwidth for a detail nobody can see once it is exploding. So the book's own
 * demonstration of that word is what flies apart, which has the happy property
 * that a shout looks like the picture in the spellbook.
 */
export function borrowedBurst(word: Word, box: { width: number; height: number }, now: number): Burst {
  const sample = sampleFor(word)
  const origin = { x: box.width / 2, y: box.height / 2 }
  if (!sample) return { strokes: [], origin, hues: ringsFor(word), start: now }

  const scale =
    Math.min(box.width / sample.box.width, box.height / sample.box.height) * 0.45
  const left = origin.x - (sample.box.width * scale) / 2
  const top = origin.y - (sample.box.height * scale) / 2

  return {
    strokes: sample.strokes.map((stroke, index) => ({
      points: stroke.map((point) => ({ x: left + point.x * scale, y: top + point.y * scale })),
      times: stroke.map(() => now),
      hue: PALETTE[(index + 1) % PALETTE.length],
      drawing: false,
      mark: 0,
    })),
    origin,
    hues: ringsFor(word),
    start: now,
  }
}

/** The finger goes down: a new stroke, in the next colour. */
export function pressInk(ink: InkState, at: Pt, stamp: number) {
  ink.hue = (ink.hue + 1) % PALETTE.length
  ink.strokes.push({
    points: [at],
    times: [performance.now()],
    hue: PALETTE[ink.hue],
    drawing: true,
    mark: stamp,
  })
}

/**
 * The finger moves.
 *
 * Coalesced events, where the browser has them: a phone delivers pointer moves
 * at 60Hz while sampling the glass at 120 or 240, and the samples it held back
 * are exactly the ones that make a curve a curve rather than a run of chords.
 *
 * Filtered by timestamp, and that filter is not a nicety. The first move of a
 * stroke arrives carrying every sample since the *last* dispatched move -
 * which, with a mouse, includes the travel from wherever the pointer was before
 * the button went down. Taken whole, every stroke began with a line from the
 * end of the previous one: two strokes of an X came out as one bent one and
 * spelled nothing, which is exactly how the probe caught it.
 */
export function dragInk(ink: InkState, event: PointerEvent, box: { left: number; top: number }) {
  const stroke = ink.strokes[ink.strokes.length - 1]
  if (!stroke?.drawing) return

  const now = performance.now()
  const many = (event.getCoalescedEvents?.() ?? []).filter((one) => one.timeStamp > stroke.mark)
  stroke.mark = event.timeStamp

  for (const one of many.length > 1 ? many : [event]) {
    stroke.points.push({ x: one.clientX - box.left, y: one.clientY - box.top })
    stroke.times.push(now)
  }
}

/** The finger is off the glass, one way or the other. */
export function liftInk(ink: InkState) {
  const stroke = ink.strokes[ink.strokes.length - 1]
  if (stroke) stroke.drawing = false
}

/** Everything gone, and nothing half-read. */
export function wipeInk(ink: InkState) {
  ink.strokes = []
  ink.burst = null
  ink.reader.reset()
}
