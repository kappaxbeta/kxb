import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describeProblems, parseXp } from '../document/format'

/**
 * Peep Beat's song, played by hands of different kinds.
 *
 * The one that matters is the first: somebody holding down everything used to
 * score well, because a press with no note under it was free. `song.js` has no
 * drawing and no clock in it so that this can be asked without a browser.
 */

interface Run {
  score: number
  best: number
  perfect: number
  missed: number
  wrong: number
}
interface Song {
  STEP: number
  STEPS: number
  noteAt: (step: number) => number | null
  fresh: () => Run
  press: (run: Run, lane: number, at: number) => 'perfect' | 'good' | 'wrong'
  slip: (run: Run, at: number) => boolean
  over: (at: number) => boolean
}

const FILE = path.join(import.meta.dir, '../../../../public/xp/xps/peep-beat.xp.json')
const parsed = parseXp(JSON.parse(readFileSync(FILE, 'utf8')))
if (!parsed.ok) throw new Error(describeProblems(parsed.problems))
const SONG = new Function(`${parsed.document.sketch?.files['song.js']}\nreturn SONG`)() as Song

const END = SONG.STEP * SONG.STEPS + 1000

/** The whole song at sixty frames a second, with a hand that is asked each frame. */
function play(hand: (at: number, frame: number) => number[]): Run {
  const run = SONG.fresh()
  let frame = 0
  for (let at = -500; at < END; at += 1000 / 60) {
    if (!SONG.over(at)) for (const lane of hand(at, frame)) SONG.press(run, lane, at)
    SONG.slip(run, at)
    frame += 1
  }
  return run
}

/** Every note once, this many ms late. */
function player(late: number) {
  let next = 0
  return (at: number) => {
    if (at < next * SONG.STEP + late) return []
    const lane = SONG.noteAt(next)
    next += 1
    return lane === null ? [] : [lane]
  }
}

const notes = Array.from({ length: SONG.STEPS }, (_, step) => SONG.noteAt(step)).filter((n) => n !== null)

describe('Peep Beat', () => {
  const fair = play(player(20))

  test('somebody on the beat hits every note', () => {
    expect(fair).toMatchObject({ perfect: notes.length, missed: 0, wrong: 0, best: notes.length })
  })

  test.each([
    ['nonstop', (_: number, frame: number) => (frame % 6 === 0 ? [0, 1, 2] : [])],
    ['on every beat', (at: number) => (at >= 0 && at % SONG.STEP < 1000 / 60 ? [0, 1, 2] : [])],
  ])('all three keys %s is worth nothing', (_, hand) => {
    expect(play(hand).score).toBeLessThan(10)
  })

  test('one wrong press is a small price', () => {
    const run = SONG.fresh()
    run.score = 50
    expect(SONG.press(run, 1, 0)).toBe('wrong')
    expect(run.score).toBe(48)
  })

  test('a note nobody presses is missed once', () => {
    expect(play(() => []).missed).toBe(notes.length)
  })

  test('it ends, after about a minute', () => {
    expect(SONG.over(60_000)).toBe(false)
    expect(SONG.over(70_000)).toBe(true)
    expect(SONG.noteAt(SONG.STEPS)).toBeNull()
  })
})
