import { resting } from '@kxb/gamepad'
import { drawHolo, makeHolo } from './draw-holo'
import { drawLane } from './draw-lane'
import { drawPieces } from './draw-pieces'
import { newGame, throwBall, tick, type Game, type GameEvent } from './game'
import { attachInput } from './input'
import { makeSound } from './sound'
import { fitView, laneSpace, screenSpace, type View } from './view'

/**
 * The loop: input in, game forward, sound out, picture drawn.
 *
 * Everything per-frame lives here and outside React. The component above it
 * only hears about the moments that change the scoreboard - a throw, a
 * result, the next ball, the end - through `onEvent`, so sixty frames a
 * second never re-render anything.
 */

export interface Snapshot {
  rolls: number[]
  bumpers: boolean
}

export interface Engine {
  restart(): void
  setMuted(muted: boolean): void
  /** Whether the lane takes input: off while the cover or the final sheet is up. */
  setEnabled(enabled: boolean): void
  dispose(): void
}

/** Room left at the top for the scoreboard, in CSS pixels. */
const TOP = { narrow: 118, wide: 104 }

export function startEngine(
  canvas: HTMLCanvasElement,
  onEvent: (e: GameEvent, s: Snapshot) => void,
): Engine {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { restart() {}, setMuted() {}, setEnabled() {}, dispose() {} }

  const holo = makeHolo()
  const sound = makeSound()
  let game: Game = newGame()
  let view: View = fitView(1, 1, 1, 0, 0)
  let bumperLift = 0
  let clock = 0
  let last = performance.now()
  let frame = 0
  let enabled = false

  const snapshot = (): Snapshot => ({ rolls: [...game.rolls], bumpers: game.world.bumpers })
  const emit = (e: GameEvent) => onEvent(e, snapshot())

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(r.width * dpr))
    canvas.height = Math.max(1, Math.round(r.height * dpr))
    view = fitView(r.width, r.height, dpr, r.width < 640 ? TOP.narrow : TOP.wide, 14)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  const input = attachInput(canvas, {
    game: () => game,
    view: () => view,
    gesture: () => sound.unlock(),
    enabled: () => enabled,
    throw: t => {
      if (throwBall(game, t)) emit({ type: 'throw' })
    },
  })

  const loop = (now: number) => {
    const dt = resting() ? 0 : Math.min((now - last) / 1000, 1 / 20)
    last = now
    clock += dt

    input.update(dt)
    for (const e of tick(game, dt)) {
      if (e.type === 'result') {
        if (e.outcome === 'strike') sound.strike()
        if (e.outcome === 'gutter') sound.pity()
      }
      emit(e)
    }

    const hits = game.world.hits
    if (hits.length) {
      sound.clack(Math.max(...hits))
      hits.length = 0
    }
    const ball = game.world.ball
    sound.roll(game.phase === 'rolling' && !ball.gone ? Math.hypot(ball.vx, ball.vy) : 0)
    bumperLift += ((game.world.bumpers ? 1 : 0) - bumperLift) * Math.min(1, dt * 5)

    screenSpace(ctx, view)
    drawHolo(ctx, view, holo, clock, input.tilt)
    laneSpace(ctx, view)
    drawLane(ctx, clock, bumperLift)
    drawPieces(ctx, game, clock)

    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)

  return {
    restart() {
      game = newGame()
      emit({ type: 'ready' })
    },
    setMuted: m => sound.setMuted(m),
    setEnabled(e) {
      enabled = e
      // Called from the click that closes the card, which is a gesture: sound may start.
      if (e) sound.unlock()
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      input.dispose()
      sound.dispose()
    },
  }
}
