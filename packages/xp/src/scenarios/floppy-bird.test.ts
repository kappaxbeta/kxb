import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describeProblems, parseXp } from '../document/format'

/**
 * Floppy Bird's course, flown without a browser.
 *
 * The gates are new every day and nobody looks at them first, so "can this one
 * be flown at all" is a question that has to be answered for days that have not
 * happened yet. `course.js` is kept free of drawing and of clocks for exactly
 * this: the test lifts it out of the shipped document and looks for a way
 * through it, with a thumb no faster than a person's.
 */

interface Disk {
  dist: number
  y: number
  v: number
}
interface Gate {
  x: number
  mid: number
  top: number
  bottom: number
}
interface Day {
  gate: (index: number) => Gate
}
interface Course {
  FLOOR: number
  HALF: number
  R: number
  seedOf: (ms: number) => number
  lay: (seed: number) => Day
  fresh: () => Disk
  step: (disk: Disk, dt: number) => void
  flap: (disk: Disk) => void
  hit: (day: Day, disk: Disk) => boolean
  passed: (dist: number) => number
}

const FILE = path.join(import.meta.dir, '../../../../public/xp/xps/floppy-bird.xp.json')
const parsed = parseXp(JSON.parse(readFileSync(FILE, 'utf8')))

function course(): Course {
  if (!parsed.ok) throw new Error(describeProblems(parsed.problems))
  const source = parsed.document.sketch?.files['course.js'] ?? ''
  return new Function(`${source}\nreturn COURSE`)() as Course
}

/** How often the pilot may press: five times a second, which is a calm thumb. */
const THUMB = 0.2
const STEPS = 48

/**
 * The furthest gate there is a way through to.
 *
 * Every press is a choice, so this is a search: try the one that ends nearer
 * the middle of the next gap, and come back to try the other when it turns out
 * to lead into a tower. Where it has already been is remembered, coarsely, so
 * a day with no way through says so instead of looking for ever.
 */
function reach(rules: Course, day: Day, enough: number): number {
  const been = new Set<string>()
  const open: { disk: Disk; turn: number }[] = [{ disk: rules.fresh(), turn: 0 }]
  let best = 0
  for (let at = open.pop(); at && best < enough; at = open.pop()) {
    const key = `${at.turn}:${Math.round(at.disk.y)}:${Math.round(at.disk.v / 12)}`
    if (been.has(key)) continue
    been.add(key)

    const ways: Disk[] = []
    for (const press of [true, false]) {
      const disk = { ...at.disk }
      if (press) rules.flap(disk)
      let alive = true
      for (let i = 0; i < STEPS && alive; i += 1) {
        rules.step(disk, THUMB / STEPS)
        alive = !rules.hit(day, disk)
      }
      if (alive) ways.push(disk)
    }
    const off = (disk: Disk) => Math.abs(disk.y - day.gate(rules.passed(disk.dist)).mid)
    ways.sort((a, b) => off(b) - off(a))
    for (const disk of ways) {
      best = Math.max(best, rules.passed(disk.dist))
      open.push({ disk, turn: at.turn + 1 })
    }
  }
  return best
}

describe('floppy bird', () => {
  test('the document is one we can open', () => {
    expect(parsed.ok ? [] : parsed.problems).toEqual([])
  })

  test('the same day is the same course, and the next one is not', () => {
    const rules = course()
    const noon = Date.UTC(2026, 11, 20, 12)
    const heights = (ms: number) => {
      const day = rules.lay(rules.seedOf(ms))
      return Array.from({ length: 12 }, (_, i) => day.gate(i).mid)
    }
    expect(heights(noon)).toEqual(heights(noon + 11 * 3_600_000))
    expect(heights(noon)).not.toEqual(heights(noon + 24 * 3_600_000))
  })

  test('every gate leaves a tower at both ends', () => {
    const rules = course()
    const day = rules.lay(rules.seedOf(Date.UTC(2026, 11, 20)))
    for (let i = 0; i < 200; i += 1) {
      expect(day.gate(i).top).toBeGreaterThan(10)
      expect(day.gate(i).bottom).toBeLessThan(rules.FLOOR - 10)
    }
  })

  test('sixty days in a row have a way past sixty gates', () => {
    const rules = course()
    const from = rules.seedOf(Date.UTC(2026, 11, 20))
    const short = Array.from({ length: 60 }, (_, i) => from + i)
      .map((seed) => ({ seed, gates: reach(rules, rules.lay(seed), 60) }))
      .filter((one) => one.gates < 60)
    expect(short).toEqual([])
  })

  test('doing nothing hits the street before the first gate', () => {
    const rules = course()
    const day = rules.lay(1)
    const disk = rules.fresh()
    while (!rules.hit(day, disk)) rules.step(disk, 1 / 240)
    expect(rules.passed(disk.dist)).toBe(0)
  })
})
