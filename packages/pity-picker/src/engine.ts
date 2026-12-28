import { resting } from '@kxb/gamepad'
import { autopilot } from './autopilot'
import { drawGlitch, drawPicker, type Trail } from './draw-actors'
import { drawMaze, drawPickups, paintMaze, type MazeArt } from './draw-maze'
import { drawVoid, makeSky } from './draw-void'
import { burst, drawEffects, makeEffects, popup, updateEffects } from './effects'
import { codeOf, newGame, tick, type Game, type GameEvent, type Phase } from './game'
import { t } from './german'
import { CX, H, W } from './grid'
import { attachInput } from './input'
import { placeOf } from './mover'
import { sorryLine } from './pity'
import { makeSound } from './sound'
import { fitView, screenX, screenY, type View } from './view'

/**
 * The loop: hand in, game forward, sound out, picture drawn.
 *
 * Everything per-frame lives here, outside React. The component above it hears
 * only about the moments that change the HUD - a pickup, a catch, a cleared
 * maze, the end - through `onEvent`, and only from a real run: the demo behind
 * the cover plays silently and tells nobody.
 *
 * There is always a game running. Mounting starts a demo on the seed the cover
 * shows, so the box art has a maze being played behind it; `play` swaps it for
 * a real run on the same maze.
 */

export interface Snapshot {
  score: number
  lives: number
  caught: number
  caughtTotal: number
  level: number
  cleared: number
  phase: Phase
  code: string
}

export interface Engine {
  /** A real run, from the first maze of `seed`. */
  play(seed: number): void
  /** The attract mode: the autopilot playing `seed`, no sound, no events. */
  demo(seed: number): void
  setMuted(muted: boolean): void
  /** Whether anybody has steered yet in this run. */
  steered(): boolean
  dispose(): void
}

/** Room left at the top for the HUD, in CSS pixels. */
const TOP = { narrow: 66, wide: 74 }
/** And at the bottom, for the steering hint. */
const BOTTOM = 30
const TRAIL = 9

export function startEngine(
  canvas: HTMLCanvasElement,
  surface: HTMLElement,
  seed: number,
  onEvent: (e: GameEvent, s: Snapshot) => void,
): Engine {
  const ctx = canvas.getContext('2d')
  const inert: Engine = { play() {}, demo() {}, setMuted() {}, steered: () => false, dispose() {} }
  if (!ctx) return inert

  const sky = makeSky()
  const sound = makeSound()
  const fx = makeEffects()
  const font = getComputedStyle(canvas).fontFamily || 'monospace'
  let game: Game = newGame(seed, true)
  let view: View = fitView(1, 1, 1, 0, 0)
  let art: MazeArt | null = null
  let artKey = ''
  let trail: Trail[] = []
  let bite = 0
  let shake = 0
  let clock = 0
  let last = performance.now()
  let frame = 0

  const snapshot = (): Snapshot => ({
    score: game.score,
    lives: game.lives,
    caught: game.caught,
    caughtTotal: game.caughtTotal,
    level: game.level,
    cleared: game.cleared,
    phase: game.phase,
    code: codeOf(game),
  })

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(r.width * dpr))
    canvas.height = Math.max(1, Math.round(r.height * dpr))
    view = fitView(r.width, r.height, dpr, r.width < 640 ? TOP.narrow : TOP.wide, BOTTOM)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  const input = attachInput(surface, () => sound.unlock(), () => !game.demo)

  const react = (e: GameEvent) => {
    const loud = !game.demo
    switch (e.type) {
      case 'pick':
        if (loud) sound.pick()
        bite = 1
        if (e.magnet) burst(fx, e.x, e.y, 3, 2.5)
        break
      case 'prism':
        if (loud) sound.prism()
        burst(fx, e.x, e.y, 18, 5)
        break
      case 'unpick':
        if (loud) sound.unpick(game.chain)
        popup(fx, e.x, e.y, `${e.points}`)
        burst(fx, e.x, e.y, 22, 6)
        break
      case 'caught':
        if (loud) sound.caught()
        shake = 0.5
        burst(fx, e.x, e.y, 46, 7)
        break
      case 'pity':
        if (loud) sound.pity()
        else popup(fx, CX, 11, sorryLine(e.caught))
        break
      case 'clear':
        if (loud) sound.clear()
        break
      case 'go':
        if (loud) sound.go()
        break
      case 'life':
        if (loud) sound.life()
        break
    }
    if (loud) onEvent(e, snapshot())
  }

  const loop = (now: number) => {
    const dt = resting() ? 0 : Math.min((now - last) / 1000, 1 / 20)
    last = now
    clock += dt

    for (const e of tick(game, dt, input.take(), game.demo ? autopilot : undefined)) react(e)
    updateEffects(fx, dt)
    bite = Math.max(0, bite - dt * 6)
    shake = Math.max(0, shake - dt)

    const at = placeOf(game.picker)
    if (game.phase === 'play') {
      trail.push({ x: at.x, y: at.y })
      if (trail.length > TRAIL) trail.shift()
    } else if (game.phase !== 'clear') trail = []

    const key = `${game.maze.seed}:${view.s}:${view.dpr}`
    if (key !== artKey) {
      art = paintMaze(game.maze, view)
      artKey = key
    }

    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    drawVoid(ctx, view, sky, clock)
    if (shake > 0) {
      const k = shake * view.s * 0.5
      ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k)
    }
    const flash = game.phase === 'clear' && Math.sin(game.phaseTime * 16) > 0 ? 0.7 : 0
    if (art) drawMaze(ctx, view, art, clock, flash)
    drawPickups(ctx, view, game.pickups, clock)
    nestText(ctx, view, game, font, clock)

    ctx.save()
    ctx.beginPath()
    ctx.rect(view.ox, view.oy - view.s, W * view.s, (H + 2) * view.s)
    ctx.clip()
    const frozen = game.phase === 'caught'
    for (const g of game.glitches) {
      if (game.phase === 'clear') continue
      drawGlitch(ctx, view, g, placeOf(g), clock, game.scared, frozen)
    }
    const gone = (game.phase === 'caught' && game.phaseTime > 0.12) || game.phase === 'over'
    if (!gone) drawPicker(ctx, view, at, game.picker.dir, clock, trail, bite)
    ctx.restore()

    drawEffects(ctx, view, fx, font)
    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)

  return {
    play(next) {
      game = newGame(next, false)
      trail = []
      sound.unlock()
      onEvent({ type: 'ready' }, snapshot())
    },
    demo(next) {
      game = newGame(next, true)
      trail = []
    },
    setMuted: (m) => sound.setMuted(m),
    steered: () => input.used(),
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      input.dispose()
      sound.dispose()
    },
  }
}

/**
 * The words in the empty nest: READY? before the start, the maze number while
 * playing. In its top half, because the glitches wait in the middle row.
 */
function nestText(ctx: CanvasRenderingContext2D, v: View, game: Game, font: string, clock: number) {
  if (game.demo) return
  const x = screenX(v, CX)
  const y = screenY(v, 9.35)
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (game.phase === 'ready') {
    ctx.font = `${Math.round(v.s * 1.25)}px ${font}`
    const gradient = ctx.createLinearGradient(x - v.s * 3, 0, x + v.s * 3, 0)
    ;[0, 0.5, 1].forEach((stop, i) => gradient.addColorStop(stop, `hsl(${clock * 120 + i * 80}, 100%, 70%)`))
    ctx.fillStyle = gradient
    ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(clock * 4))
    ctx.fillText(t('READY?'), x, y)
  } else if (game.phase === 'clear') {
    ctx.font = `${Math.round(v.s * 1.1)}px ${font}`
    ctx.fillStyle = '#fff36b'
    ctx.fillText(t('CLEAN!'), x, y)
  } else {
    ctx.font = `${Math.round(v.s * 0.8)}px ${font}`
    ctx.fillStyle = 'rgba(215, 251, 255, 0.22)'
    ctx.fillText(t('MAZE {n}', { n: game.level + 1 }), x, y)
  }
  ctx.restore()
}
