import { pilot } from './demo'
import { corners, drawRocks } from './draw-rocks'
import { drawSaucer, drawShip, drawShots, drawWake, HULL_EDGES, makeWake, shipOf, trail } from './draw-ship'
import { drawSky, makeSky } from './draw-sky'
import { drawStick } from './draw-stick'
import { fieldFor, type Field } from './field'
import { newGame, pityOf, refit, tick, type Game, type GameEvent } from './game'
import { resting, takePad } from '@kxb/gamepad'
import { padSheet } from './gamepad'
import { t } from './german'
import { attachInput } from './input'
import { INK, ROCK_INK } from './palette'
import { burst, drawFx, label, makeFx, moveFx, shard } from './particles'
import { freshSeed } from './random'
import { drawSheet, makeSheet, moveSheet, ring } from './ripple'
import { makeSound } from './sound'
import { fieldSpace, fitView, screenSpace } from './view'

/**
 * The loop: hands in, game forward, sound and sparks out, picture drawn.
 *
 * Everything per-frame lives here and outside React. It runs in one of two
 * modes. `demo` is the attract screen - ./demo flies, nothing is heard, and
 * nobody is told the score - and is what plays behind the cover and the last
 * card. `play` is yours: the hands drive, the sound is on, and every event
 * goes up to the component through `onEvent`, which only re-renders for the
 * moments a HUD cares about.
 */
export interface Engine {
  /** A fresh game in your hands. Called from a click, so sound may start. */
  play(): void
  /** Back to the attract screen. */
  attract(): void
  warp(): void
  setMuted(muted: boolean): void
  dispose(): void
}

/** How many ships the demo pretends to have lost already. */
const DEMO_DEATHS = 2

/**
 * A game for the attract screen: pitied from the start. The box promises
 * rocks with feelings, and at no pity at all they have no faces to show.
 */
function demoGame(field: Field): Game {
  return { ...newGame(freshSeed(), field), deaths: DEMO_DEATHS }
}

export function startEngine(canvas: HTMLCanvasElement, onEvent: (e: GameEvent, g: Game) => void): Engine {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { play() {}, attract() {}, warp() {}, setMuted() {}, dispose() {} }

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const sound = makeSound()
  const sky = makeSky()
  const sheet = makeSheet()
  const wake = makeWake()
  const fx = makeFx()
  let field = fieldFor(1, 1)
  let view = fitView(1, 1, 1, field)
  let mode: 'demo' | 'play' = 'demo'
  let game: Game = demoGame(field)
  let font = 'monospace'
  let clock = 0
  let last = performance.now()
  let frame = 0
  let wakeWait = 0
  let shake = 0
  let flash = 0
  let pulse = 0
  let urgency = 0

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(r.width * dpr)
    canvas.height = Math.round(r.height * dpr)
    field = fieldFor(r.width, r.height)
    view = fitView(r.width, r.height, dpr, field)
    refit(game, field)
    wake.points = []
    const pixel = getComputedStyle(canvas).getPropertyValue('--font-pixel').trim()
    if (pixel) font = pixel
  }
  resize()
  // Seeded for a square until now; the first wave should be laid out on the real sheet.
  game = demoGame(field)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  const input = attachInput(canvas, {
    view: () => view,
    gesture: () => {
      if (mode === 'play') sound.unlock()
    },
    enabled: () => mode === 'play',
  })
  const unplug = takePad(padSheet(input.lean, () => mode === 'play'))

  const jolt = (amount: number, light: number) => {
    shake = Math.max(shake, calm ? 0 : amount)
    flash = Math.max(flash, calm ? 0 : light)
  }

  /** What an event looks like, in either mode. */
  const show = (e: GameEvent) => {
    switch (e.type) {
      case 'break': {
        const ink = ROCK_INK[e.size]
        const { x, y } = e.rock
        const c = Math.cos(e.rock.angle)
        const s = Math.sin(e.rock.angle)
        const edge = corners(e.rock).map(p => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }))
        edge.forEach((p, i) => shard(fx, x, y, p, edge[(i + 1) % edge.length], ink, 22 + 14 * (4 - e.size), 0.75))
        burst(fx, x, y, [ink, INK.ice, INK.pink], 6 + e.size * 6, 80)
        ring(sheet, x, y, 3 + e.size * 2.6)
        if (e.points) label(fx, x, y, String(e.points), INK.sun)
        jolt(e.size * 0.13, 0)
        break
      }
      case 'saucer-hit':
        burst(fx, e.x, e.y, [INK.mint, INK.sun, INK.hot], 40, 120)
        ring(sheet, e.x, e.y, 12)
        if (e.points) label(fx, e.x, e.y, String(e.points), INK.mint)
        jolt(0.5, 0.15)
        break
      case 'warp':
        burst(fx, e.from.x, e.from.y, [INK.aqua, INK.ice], 18, 70)
        burst(fx, e.to.x, e.to.y, [INK.aqua, INK.lilac], 26, 100)
        ring(sheet, e.from.x, e.from.y, -9)
        ring(sheet, e.to.x, e.to.y, 9)
        break
      case 'pop':
        burst(fx, e.x, e.y, [INK.mint, INK.ice], 30, 100)
        ring(sheet, e.x, e.y, 10)
        jolt(0.4, 0.2)
        break
      case 'lost': {
        const c = Math.cos(e.angle)
        const s = Math.sin(e.angle)
        const around = ([x, y]: readonly [number, number]) => ({ x: x * c - y * s, y: x * s + y * c })
        for (const [a, b] of HULL_EDGES) shard(fx, e.x, e.y, around(a), around(b), INK.ice, 26, 1.7)
        burst(fx, e.x, e.y, [INK.hot, INK.peach, INK.sun], 60, 130)
        ring(sheet, e.x, e.y, 17)
        jolt(1, 0.55)
        break
      }
      case 'respawn':
        ring(sheet, e.x, e.y, -8)
        break
      case 'cleared':
        ring(sheet, field.w / 2, field.h / 2, 14)
        jolt(0, 0.25)
        break
      case 'beat':
        pulse = 1
        urgency = e.urgency
        break
      case 'spare':
        label(fx, game.ship.x, game.ship.y - 14, t('+1 SHIP'), INK.mint)
        break
    }
  }

  const draw = () => {
    screenSpace(ctx, view)
    drawSky(ctx, view, sky, clock, urgency)
    const jump = shake * shake * 9
    fieldSpace(ctx, view, (Math.random() - 0.5) * jump, (Math.random() - 0.5) * jump)
    ctx.save()
    if (view.ox > 1 || view.oy > 1) {
      // A margin: the far copies of things must not be seen standing in it.
      ctx.beginPath()
      ctx.rect(0, 0, field.w, field.h)
      ctx.clip()
    }
    const ship = shipOf(game)
    drawSheet(ctx, sheet, field, ship, pulse)
    drawWake(ctx, wake, field)
    drawRocks(ctx, game.rocks, field, ship, pityOf(game), clock)
    if (game.saucer) drawSaucer(ctx, game.saucer, field, clock)
    drawShots(ctx, game.shots, field)
    if (ship) drawShip(ctx, ship, field, clock)
    drawFx(ctx, fx, field, font)
    ctx.restore()

    screenSpace(ctx, view)
    const stick = mode === 'play' ? input.stick() : null
    if (stick) drawStick(ctx, stick)
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 113, 206, ${flash * 0.4})`
      ctx.fillRect(0, 0, view.w, view.h)
    }
  }

  const loop = (now: number) => {
    const dt = resting() ? 0 : Math.max(0, Math.min((now - last) / 1000, 1 / 20))
    last = now
    clock += dt

    const controls = mode === 'play' ? input.controls(game.ship) : pilot(game, clock)
    for (const e of tick(game, dt, controls)) {
      show(e)
      if (mode === 'play') {
        sound.play(e)
        onEvent(e, game)
      } else if (e.type === 'over') {
        // The demo lost. Of course it did. Again.
        game = demoGame(field)
      }
    }

    const ship = shipOf(game)
    sound.sustain(mode === 'play' && ship ? ship.thrust : 0, mode === 'play' && !!game.saucer)
    if (ship) {
      sky.driftX += ship.vx * dt * 0.35
      sky.driftY += ship.vy * dt * 0.35
    }
    wakeWait -= dt
    if (wakeWait <= 0) {
      // By the clock and not by the frame, or a fast screen has a short tail.
      wakeWait = 1 / 60
      trail(wake, ship)
    }
    shake = Math.max(0, shake - dt * 2.2)
    flash = Math.max(0, flash - dt * 1.6)
    pulse = Math.max(0, pulse - dt * 3)
    moveSheet(sheet, dt)
    moveFx(fx, dt)
    draw()
    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)

  const start = (next: Game) => {
    input.release()
    game = next
    wake.points = []
  }

  return {
    play() {
      mode = 'play'
      start(newGame(freshSeed(), field))
      Object.assign(fx, makeFx())
      sound.unlock()
      onEvent({ type: 'score', score: 0 }, game)
    },
    attract() {
      mode = 'demo'
      start(demoGame(field))
    },
    warp: () => input.warp(),
    setMuted: m => sound.setMuted(m),
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      unplug()
      input.dispose()
      sound.dispose()
    },
  }
}
