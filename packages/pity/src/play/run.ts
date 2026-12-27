import { act, newGame, tick, type Game } from '../rules/game'
import { createPad, type Pad } from './pad'

/**
 * A run: the game, the pad, and whether time is passing.
 *
 * Outside React, because the piece moves sixty times a second and the numbers
 * beside it change every few. The canvas reads `game()` each frame; the panels
 * subscribe to `view()`, which is the same object until something they show has
 * actually changed.
 */

export type Phase = 'title' | 'playing' | 'paused' | 'over'

export interface View {
  phase: Phase
  score: number
  lines: number
  level: number
  queue: Game['queue']
  held: Game['held']
  swapped: boolean
}

export interface Run {
  pad: Pad
  game(): Game
  view(): View
  subscribe(listener: () => void): () => void
  start(): void
  pause(): void
  resume(): void
  advance(ms: number): void
}

/** A frame longer than this was the tab being away, not somebody playing slowly. */
const LONGEST_MS = 100

/**
 * How long the end stays on screen whatever is pressed.
 *
 * A game is mostly lost while hammering Space, and Space is also what presses
 * "Again" - so without this the score is gone before it has been read.
 */
const MOURNING_MS = 900

const freshSeed = () => Math.floor(Math.random() * 2 ** 31)

const viewOf = (game: Game, phase: Phase): View => ({
  phase,
  score: game.score,
  lines: game.lines,
  level: game.level,
  queue: game.queue,
  held: game.held,
  swapped: game.swapped,
})

const same = (a: View, b: View): boolean =>
  (Object.keys(a) as (keyof View)[]).every((key) => a[key] === b[key])

export function createRun(): Run {
  const pad = createPad()
  const listeners = new Set<() => void>()
  let game = newGame(freshSeed())
  let phase: Phase = 'title'
  let view = viewOf(game, phase)
  let endedAt = -Infinity

  const publish = () => {
    const now = viewOf(game, phase)
    if (same(view, now)) return
    view = now
    for (const listener of listeners) listener()
  }

  const go = (to: Phase) => {
    phase = to
    pad.release()
    publish()
  }

  return {
    pad,
    game: () => game,
    view: () => view,
    subscribe(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    start() {
      if (performance.now() - endedAt < MOURNING_MS) return
      game = newGame(freshSeed())
      go('playing')
    },
    pause: () => void (phase === 'playing' && go('paused')),
    resume: () => void (phase === 'paused' && go('playing')),
    advance(ms) {
      if (phase !== 'playing') return
      const passed = Math.min(ms, LONGEST_MS)
      const { actions, soft } = pad.take(passed)
      for (const action of actions) game = act(game, action)
      game = tick(game, passed, soft)
      if (game.over) {
        endedAt = performance.now()
        go('over')
      } else publish()
    },
  }
}
