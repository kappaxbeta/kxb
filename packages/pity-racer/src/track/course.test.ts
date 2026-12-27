import { describe, expect, test } from 'bun:test'
import { attempt, clear, courseCode, growCourse, seedFromCode, spotAt } from './index'
import { dot, gap, size } from './vec'

// Grown once for the whole file, and checked in bulk: one `expect` per metre is most of a test's time.
const COURSES = Array.from({ length: 24 }, (_, index) => growCourse(index * 104729 + 17))

describe('a course', () => {
  test('is the same course for the same code', () => {
    const { made } = attempt(4242)
    const course = growCourse(4242)
    expect(course.road.at).toEqual(made!.road.at.map((p) => p))
    expect(seedFromCode(courseCode(4242))).toBe(4242)
  })

  test('always has a looping, joins up, and never drives through itself', () => {
    for (const { seed, road, loops, pads, boxes } of COURSES) {
      expect(loops, String(seed)).toBeGreaterThan(0)
      expect(clear(road), String(seed)).toBe(true)
      const widest = Math.max(...road.at.map((p, index) => gap(p, road.at[(index + 1) % road.count])))
      expect(widest).toBeLessThan(road.step * 1.5)
      expect(road.length).toBeGreaterThan(1300)
      expect(road.length).toBeLessThan(2700)
      expect(pads.length).toBeGreaterThan(4)
      expect(boxes.length).toBeGreaterThanOrEqual(12)
    }
  })

  test('goes all the way over in a looping, and is upright on the start line', () => {
    for (const { road } of COURSES) {
      const inLoop = road.up.filter((_, index) => road.stunt[index] === 'loop')
      expect(Math.min(...inLoop.map((up) => up[1]))).toBeLessThan(-0.9)
      expect(road.up[0][1]).toBeGreaterThan(0.9)
      expect(Math.max(...road.up.map((up) => up[1]))).toBeGreaterThan(0.95)
    }
  })

  test('has a square frame everywhere, and never flips from one metre to the next', () => {
    let skew = 0
    let stretch = 0
    let smoothest = 1
    for (const { road } of COURSES) {
      for (let s = 0; s < road.length; s += 3.7) {
        const { ahead, up, right } = spotAt(road, s)
        skew = Math.max(skew, Math.abs(dot(ahead, up)), Math.abs(dot(up, right)), Math.abs(dot(right, ahead)))
        stretch = Math.max(stretch, Math.abs(size(up) - 1))
        smoothest = Math.min(smoothest, dot(up, spotAt(road, s + 1).up))
      }
    }
    expect(skew).toBeLessThan(1e-6)
    expect(stretch).toBeLessThan(1e-6)
    expect(smoothest).toBeGreaterThan(0.97)
  })
})
