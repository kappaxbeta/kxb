import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import type { Run } from '../rules'
import { beast, ghost, roomWith } from '../rules/testing'
import { Desk } from './desk'
import { keepRun, readRun } from './shelf'

/**
 * The end of a room is told by timers, and nobody waits for timers: a held
 * arrow sends another step every few milliseconds, also into the turn that
 * ended it. Whatever is pressed meanwhile, the card has to come, because it is
 * the only way on.
 */
const LONG = 5000

/** Time, moved by hand: this Bun has no fake timers of its own that move. */
let now = 0
let ids = 0
let timers = new Map<number, { at: number; then: () => void }>()
function pass(ms: number): void {
  const until = now + ms
  for (;;) {
    const [next] = [...timers].filter(([, one]) => one.at <= until).sort(([, a], [, b]) => a.at - b.at)
    if (!next) break
    timers.delete(next[0])
    now = next[1].at
    next[1].then()
  }
  now = until
}

beforeEach(() => {
  now = 0
  timers = new Map()
  const kept = new Map<string, string>()
  globalThis.window = {
    localStorage: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) },
    setTimeout: (then: () => void, ms: number) => {
      timers.set(++ids, { at: now + ms, then })
      return ids
    },
    clearTimeout: (timer: number) => void timers.delete(timer),
  } as unknown as typeof globalThis.window
})
// Deleted and not set to undefined: every test file shares one global, and others ask whether there is a window at all.
afterEach(() => {
  delete (globalThis as { window?: unknown }).window
})

/** A desk in the middle of this run, with no picture: there is no WebGL here, and the desk does not need any. */
function playing(run: Run): Desk {
  keepRun(run)
  const desk = new Desk(1)
  Object.assign(desk.read(), { saved: readRun() })
  desk.resume()
  return desk
}

const AT = { x: 3, y: 3 }
/** One heart left, and a cube that has already said it will take it. */
const doomed = (): Run => {
  const run = roomWith(AT, [beast('cube', 3, 2, { do: 'strike', tiles: [AT] })], [ghost('sleeper', 6, 6, 9)])
  return { ...run, you: { ...run.you, hp: 1 } }
}
/** One blow away from an empty room. */
const nearly = (room = 0): Run => ({ ...roomWith(AT, [{ ...beast('cube', 3, 2), hp: 1 }]), room })

describe('the end of a room', () => {
  for (const [name, run, press, at] of [
    ['dying', doomed(), (desk: Desk) => desk.wait(), 'dead'],
    ['clearing it', nearly(), (desk: Desk) => desk.go(0), 'offer'],
    ['getting out', nearly(9), (desk: Desk) => desk.go(0), 'out'],
  ] as const) {
    it(`puts its card up after ${name}`, () => {
      const desk = playing(run)
      press(desk)
      pass(LONG)
      expect(desk.read().run.stage.at).toBe(at)
      expect(desk.read().card).toBe(true)
    })

    for (const gap of [10, 60, 200, 600]) {
      it(`puts its card up after ${name}, with a step pressed ${gap} ms later`, () => {
        const desk = playing(run)
        press(desk)
        pass(gap)
        desk.go(3)
        pass(LONG)
        expect(desk.read().run.stage.at).toBe(at)
        expect(desk.read().card).toBe(true)
      })
    }

    it(`puts its card up after ${name}, with an arrow held down all through it`, () => {
      const desk = playing(run)
      press(desk)
      for (let held = 0; held < LONG; held += 30) {
        desk.go(3)
        pass(30)
      }
      expect(desk.read().card).toBe(true)
    })
  }
})
