import { resting } from '@kxb/gamepad'
import { follow, inView, newView, screenSpace, seaSpace } from './camera'
import { angler, HABITS } from './demo'
import { drawFish, drawJelly } from './draw-fish'
import { drawLeap, drawLine } from './draw-line'
import { drawPier } from './draw-pier'
import { drawRuins } from './draw-ruins'
import { drawDolphin, drawSky, makeSky } from './draw-sky'
import { drawMarks, drawWater, makeWater } from './draw-water'
import { newGame, pityOf, refit, tick, type Game, type GameEvent } from './game'
import { attachInput } from './input'
import { DAY } from './night'
import { drawFx, makeFx, moveFx } from './particles'
import { promptFor, type Prompt } from './prompt'
import { freshSeed, seeded } from './random'
import { seaFor, type Sea } from './sea'
import { settle, show, type Stage } from './show'
import { makeSound } from './sound'
import { makeSurface, moveSurface } from './surface'

/**
 * The loop: one button in, game forward, sound and spray out, picture drawn.
 *
 * Everything per-frame lives here and outside React. It runs in one of two
 * modes. `demo` is the attract screen - ./demo fishes, nothing is heard, and
 * nobody is told the score - and is what plays behind the cover and the last
 * card. `play` is yours, and what a HUD cares about goes up through `host`.
 */
export interface Engine {
  /** A fresh game in your hands. Called from a click, so sound may start. */
  play(): void
  /** Back to the attract screen. */
  attract(): void
  setMuted(muted: boolean): void
  dispose(): void
}

export interface EngineHost {
  event(e: GameEvent, g: Game): void
  /** How much of the day is left, 1 to 0, in steps a clock face can show. */
  light(left: number): void
  prompt(p: Prompt | null): void
}

/** What the demo has already lost: enough for the fish to have faces, which is what the box promises. */
const DEMO_SORROW = 2
/** Sea units of line to a tooth of the reel. */
const TOOTH = 9
/** A breath held when something bites. */
const HOLD = 0.09
const CLOCK_STEPS = 40

function demoGame(sea: Sea): Game {
  return { ...newGame(freshSeed(), sea), sorrow: DEMO_SORROW }
}

export function startEngine(canvas: HTMLCanvasElement, host: EngineHost): Engine {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { play() {}, attract() {}, setMuted() {}, dispose() {} }

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const sound = makeSound()
  const sky = makeSky()
  const water = makeWater()
  const stage: Stage = { fx: makeFx(), surface: makeSurface(), shake: 0, flash: 0, dolphin: null }
  let view = newView(1, 1, 1, seaFor(1, 1))
  let mode: 'demo' | 'play' = 'demo'
  let game = demoGame(view.sea)
  let pilot = angler(HABITS.cover, seeded(freshSeed()))
  let font = 'monospace'
  let clock = 0
  let last = performance.now()
  let frame = 0
  let paused = 0
  let reeled = 0
  let shownLight = -1
  let shownPrompt = ''

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(r.width * dpr)
    canvas.height = Math.round(r.height * dpr)
    const sea = seaFor(r.width, r.height)
    // Down with a fish on, the view stays down.
    const wet = game.phase === 'sinking' || game.phase === 'fighting'
    view = newView(r.width, r.height, dpr, sea, wet ? view.top : undefined)
    refit(game, sea)
    const pixel = getComputedStyle(canvas).getPropertyValue('--font-pixel').trim()
    if (pixel) font = pixel
  }
  resize()
  // Stocked for a square until now; the first sea should be laid out for the real screen.
  game = demoGame(view.sea)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  const input = attachInput(canvas, {
    gesture: () => {
      if (mode === 'play') sound.unlock()
    },
    enabled: () => mode === 'play',
  })

  const draw = () => {
    const jump = stage.shake * stage.shake * 8
    const pity = pityOf(game)
    // The night's own dark: between nights the sun has to come back round.
    const light = game.phase === 'dusk' ? 0 : game.day / DAY
    seaSpace(ctx, view, (Math.random() - 0.5) * jump, (Math.random() - 0.5) * jump)
    drawSky(ctx, view, sky, light, clock)
    if (stage.dolphin !== null) drawDolphin(ctx, view, stage.dolphin)
    drawWater(ctx, view, water, stage.surface, light, clock)
    drawRuins(ctx, view, clock, font)
    drawMarks(ctx, view, font)
    drawPier(ctx, view, game, clock)
    for (const f of game.fish) {
      if (inView(view, f.y - 40, f.y + 40)) drawFish(ctx, f.kind, { ...f, pity })
    }
    for (const j of game.jellies) if (inView(view, j.y - 30, j.y + 30)) drawJelly(ctx, j.x, j.y, j.phase, j.spent)
    drawLine(ctx, game, clock, font)
    for (const l of game.leaps) drawLeap(ctx, l, pity, clock)
    drawFx(ctx, stage.fx, view.sea.w, font)

    if (stage.flash <= 0) return
    screenSpace(ctx, view)
    ctx.fillStyle = `rgba(255, 113, 206, ${stage.flash * 0.4})`
    ctx.fillRect(0, 0, view.w, view.h)
  }

  /** The reel's ratchet: a tooth for so much line, whichever way it goes. */
  const ratchet = (from: number, dt: number) => {
    const wet = game.phase === 'sinking' || game.phase === 'fighting'
    const moved = wet && dt > 0 ? game.hook.y - from : 0
    // Sinking is silent: nobody is turning the handle.
    if (moved < 0 || (moved > 0 && game.fight?.mood === 'run')) reeled += Math.abs(moved)
    if (reeled < TOOTH) return
    reeled = 0
    sound.click(moved > 0)
  }

  const tell = () => {
    const light = Math.ceil((game.phase === 'dusk' ? 0 : game.day / DAY) * CLOCK_STEPS) / CLOCK_STEPS
    if (light !== shownLight) host.light((shownLight = light))
    const prompt = promptFor(game)
    const text = prompt?.text ?? ''
    if (text !== shownPrompt) {
      shownPrompt = text
      host.prompt(prompt)
    }
  }

  const loop = (now: number) => {
    const dt = resting() ? 0 : Math.max(0, Math.min((now - last) / 1000, 1 / 20))
    last = now
    clock += dt
    paused = Math.max(0, paused - dt)

    if (paused === 0) {
      const from = game.hook.y
      for (const e of tick(game, dt, mode === 'play' ? input.held() : pilot(game, dt))) {
        show(stage, e, game, calm)
        if (e.type === 'bite' && !calm) paused = HOLD
        if (mode === 'play') {
          sound.play(e)
          host.event(e, game)
        } else if (e.type === 'over' || e.type === 'night') {
          // The demo never sees a second evening: the first is the one on the box.
          game = demoGame(view.sea)
          break
        }
      }
      if (mode === 'play') ratchet(from, dt)
    }
    if (mode === 'play') {
      sound.sustain(game.fight?.tension ?? 0, view.top + view.sea.h * 0.5)
      tell()
    }
    settle(stage, dt)
    moveSurface(stage.surface, dt)
    moveFx(stage.fx, dt)
    // The attract screen keeps the horizon: it is the box art's other half.
    follow(view, mode === 'play' ? game.phase : 'ready', game.hook.y, dt)
    draw()
    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)

  const start = (next: Game) => {
    input.release()
    game = next
    stage.dolphin = null
    paused = 0
    reeled = 0
    shownLight = -1
    shownPrompt = ''
  }

  return {
    play() {
      mode = 'play'
      start(newGame(freshSeed(), view.sea))
      stage.fx = makeFx()
      sound.unlock()
      host.event({ type: 'score', score: 0 }, game)
    },
    attract() {
      mode = 'demo'
      sound.sustain(0, 0)
      host.prompt(null)
      pilot = angler(HABITS.cover, seeded(freshSeed()))
      start(demoGame(view.sea))
    },
    setMuted: m => sound.setMuted(m),
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      input.dispose()
      sound.dispose()
    },
  }
}
