import { describe, expect, test } from 'bun:test'
import { demoPutt } from './demo'
import { generateCourse } from './generate'
import { BALL_RADIUS, HOLES } from './hole'
import { newSession, tick } from './session'
import { edge, pitEdge } from './shape'

/**
 * The promises a generated course makes: the same seed grows the same
 * course, every hole can be stood on and holed out, and pity means a round
 * always ends.
 */

const SEEDS = Array.from({ length: 60 }, (_, index) => index * 7919 + 13)

describe('generated courses', () => {
  test('a seed is a course', () => {
    expect(JSON.stringify(generateCourse(4242))).toBe(JSON.stringify(generateCourse(4242)))
    expect(JSON.stringify(generateCourse(4242))).not.toBe(JSON.stringify(generateCourse(4243)))
  })

  test('tee and cup sit well inside the walls, clear of every pit', () => {
    for (const seed of SEEDS) {
      for (const hole of generateCourse(seed)) {
        expect(hole.par).toBeGreaterThanOrEqual(2)
        expect(hole.par).toBeLessThanOrEqual(5)
        expect(edge(hole, hole.tee.x, hole.tee.z)).toBeLessThan(-0.4)
        expect(edge(hole, hole.cup.x, hole.cup.z)).toBeLessThan(-0.4)
        expect(pitEdge(hole, hole.tee.x, hole.tee.z)).toBeGreaterThan(0.5)
        expect(pitEdge(hole, hole.cup.x, hole.cup.z)).toBeGreaterThan(0.5)
        for (const bumper of hole.bumpers) expect(edge(hole, bumper.x, bumper.z)).toBeLessThan(-bumper.r)
      }
    }
  })

  test('the centre line always has a ball-wide lane past the pits', () => {
    for (const seed of SEEDS) {
      for (const hole of generateCourse(seed)) {
        for (const pit of hole.pits) {
          // The pit hugs one wall, so the far wall is at least a ball and a bit away.
          const lane = Math.min(
            ...hole.path.map((point, index) => Math.hypot(point.x - pit.x, point.z - pit.z) + hole.widths[index]),
          )
          expect(lane - pit.r).toBeGreaterThan(BALL_RADIUS * 4)
        }
      }
    }
  })

  test('the cover golfer always finishes the round, thanks to pity', () => {
    for (const seed of SEEDS.slice(0, 12)) {
      const session = newSession(seed)
      let putts = 0
      for (let frame = 0; frame < 60 * 60 * 30 && session.phase !== 'done'; frame += 1) {
        if (session.phase === 'aim' && session.phaseTime > 0.2) {
          demoPutt(session)
          putts += 1
        }
        tick(session, 1 / 60)
      }
      expect(session.phase).toBe('done')
      expect(session.card.every((strokes) => strokes != null && strokes >= 1)).toBe(true)
      expect(putts).toBeGreaterThanOrEqual(HOLES)
    }
  })
})
