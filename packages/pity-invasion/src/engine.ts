import { resting } from '@kxb/gamepad'
import { pilot } from './demo'
import { drawPieces } from './draw-pieces'
import { drawSheen, drawSpace, makeSpace, moveSpace } from './draw-space'
import { SHIP_Y } from './field'
import { newGame, tick, type Game, type GameEvent } from './game'
import { attachInput } from './input'
import { t } from './german'
import { holoHue } from './palette'
import { burst, drawFx, label, makeFx, moveFx } from './particles'
import { freshSeed } from './random'
import { makeSound } from './sound'
import { bankScale, makeBank, type Bank } from './sprite-bank'
import { fieldSpace, fitView, screenSpace, type View } from './view'

/**
 * The loop: hands in, game forward, sound and sparks out, picture drawn.
 *
 * Everything per-frame lives here and outside React. It runs in one of two
 * modes. `demo` is the attract screen - ./demo flies the cannon, nothing is
 * heard, and nobody is told the score - and is what plays behind the cover
 * and the last card. `play` is yours: the keys and the pointer drive, the
 * sound is on, and every event goes up to the component through `onEvent`,
 * which only re-renders for the moments a HUD cares about.
 */

export interface Engine {
  /** A fresh game in your hands. Called from a click, so sound may start. */
  play(): void
  /** Back to the attract screen. */
  attract(): void
  setMuted(muted: boolean): void
  /** Stop or restart the loop: a preview scrolled out of sight should cost nothing. */
  setRunning(running: boolean): void
  dispose(): void
}

export interface EngineOptions {
  /** CSS pixels left at the top for a HUD. A preview has none. */
  top?: number
}

/** Room at the top for the HUD, in CSS pixels. */
const TOP = 58
const BOTTOM = 10

export function startEngine(
  canvas: HTMLCanvasElement,
  onEvent: (e: GameEvent, g: Game) => void,
  options: EngineOptions = {},
): Engine {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { play() {}, attract() {}, setMuted() {}, setRunning() {}, dispose() {} }
  const top = options.top ?? TOP

  const sound = makeSound()
  const space = makeSpace()
  const fx = makeFx()
  let mode: 'demo' | 'play' = 'demo'
  let game: Game = newGame(freshSeed())
  let view: View = fitView(1, 1, 1, top, BOTTOM)
  let bank: Bank | null = null
  let font = 'monospace'
  let clock = 0
  let last = performance.now()
  let frame = 0
  let running = true
  let warp = 0
  let shake = 0
  let flash = 0

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(r.width * dpr))
    canvas.height = Math.max(1, Math.round(r.height * dpr))
    view = fitView(r.width, r.height, dpr, top, BOTTOM)
    const k = bankScale(view.s, dpr)
    if (!bank || bank.k !== k) bank = makeBank(k)
    // The page's pixel face, if it has one, for the numbers that float off the prism.
    const pixel = getComputedStyle(canvas).getPropertyValue('--font-pixel').trim()
    if (pixel) font = pixel
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  const input = attachInput(canvas, {
    view: () => view,
    gesture: () => {
      if (mode === 'play') sound.unlock()
    },
    enabled: () => mode === 'play',
  })

  /** What an event looks like, in either mode. */
  const show = (e: GameEvent) => {
    switch (e.type) {
      case 'kill':
        burst(fx, e.x, e.y, holoHue(e.x, e.y, clock, input.tilt.x), 16, 60)
        break
      case 'chip':
        burst(fx, e.x, e.y, 190, 4, 25, 60)
        break
      case 'clash':
        burst(fx, e.x, e.y, 50, 8, 40)
        break
      case 'pop':
        burst(fx, e.x, e.y, 300, 22, 70)
        flash = Math.max(flash, 0.25)
        break
      case 'prism-hit':
        burst(fx, e.x, e.y, (clock * 240) % 360, 40, 90, 360 * 4)
        label(fx, e.x, e.y - 6, String(e.points), 50)
        break
      case 'lost':
        burst(fx, e.x, e.y, 320, 60, 110, 360 * 2)
        shake = 1
        flash = 0.55
        break
      case 'cleared':
        warp = 1
        flash = 0.3
        break
      case 'spare':
        label(fx, game.ship.x, SHIP_Y - 10, t('+1 SHIP'), 160)
        break
    }
  }

  const loop = (now: number) => {
    const dt = resting() ? 0 : Math.min((now - last) / 1000, 1 / 20)
    last = now
    clock += dt

    const controls = mode === 'play' ? input.controls() : pilot(game, clock)
    for (const e of tick(game, dt, controls)) {
      show(e)
      if (mode === 'play') {
        sound.play(e)
        onEvent(e, game)
      } else if (e.type === 'over') {
        // The demo lost. Of course it did. Again.
        game = newGame(freshSeed())
      }
    }

    warp += ((game.phase === 'clearing' ? 1 : 0) - warp) * Math.min(1, dt * (game.phase === 'clearing' ? 3 : 1.5))
    shake = Math.max(0, shake - dt * 2.2)
    flash = Math.max(0, flash - dt * 1.6)
    moveSpace(space, dt, warp)
    moveFx(fx, dt)

    screenSpace(ctx, view)
    drawSpace(ctx, view, space, clock, warp)
    const jolt = shake * shake * 7
    fieldSpace(ctx, view, (Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt)
    if (bank) drawPieces(ctx, game, bank, clock, input.tilt.x)
    drawFx(ctx, fx, font)
    screenSpace(ctx, view)
    drawSheen(ctx, view, clock, input.tilt)
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 120, 220, ${flash * 0.35})`
      ctx.fillRect(0, 0, view.w, view.h)
    }

    if (running) frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)

  return {
    play() {
      mode = 'play'
      game = newGame(freshSeed())
      fx.sparks = []
      fx.labels = []
      sound.unlock()
      onEvent({ type: 'score', score: 0 }, game)
    },
    attract() {
      mode = 'demo'
      sound.hush()
      game = newGame(freshSeed())
    },
    setMuted: m => sound.setMuted(m),
    setRunning(r) {
      if (r === running) return
      running = r
      cancelAnimationFrame(frame)
      if (r) {
        // A long pause is not a long frame: the clock starts again from now.
        last = performance.now()
        frame = requestAnimationFrame(loop)
      }
    },
    dispose() {
      running = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      input.dispose()
      sound.dispose()
    },
  }
}
