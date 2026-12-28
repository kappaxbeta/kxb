import type { Game, GameEvent } from './game'
import { t } from './german'
import { INK, KIND_INK } from './palette'
import { bubbles, burst, label, splash, type Fx } from './particles'
import { BUCKET, TIP } from './sea'
import { poke, type Surface } from './surface'

/** The parts of the picture that events push around, and that settle by themselves. */
export interface Stage {
  fx: Fx
  surface: Surface
  /** How hard the picture is shaking, 0 to 1. */
  shake: number
  /** A wash of pink over everything, 0 to 1. */
  flash: number
  /** The dolphin's jump, 0 to 1, or null when there is none. */
  dolphin: number | null
}

/** What an event looks like, whoever is fishing. `calm` for people who asked for less motion. */
export function show(stage: Stage, e: GameEvent, g: Game, calm: boolean) {
  const { fx, surface } = stage
  const jolt = (amount: number, light: number) => {
    if (calm) return
    stage.shake = Math.max(stage.shake, amount)
    stage.flash = Math.max(stage.flash, light)
  }
  switch (e.type) {
    case 'splash':
      poke(surface, e.x / g.sea.w, e.big ? 150 : 80)
      splash(fx, e.x, [INK.ice, INK.aqua, INK.pink], e.big ? 36 : 14, e.big ? 120 : 80)
      break
    case 'jump':
      poke(surface, e.x / g.sea.w, -120)
      splash(fx, e.x, [INK.ice, KIND_INK[e.kind]], 18, 100)
      break
    case 'bite':
      burst(fx, e.x, e.y, [KIND_INK[e.kind], INK.ice], 22, 90)
      bubbles(fx, e.x, e.y, INK.ice, 8)
      jolt(0.35, 0)
      break
    case 'run':
      bubbles(fx, g.hook.x, g.hook.y, INK.aqua, 9)
      jolt(0.25, 0)
      break
    case 'sting':
      burst(fx, e.x, e.y, [INK.sun, INK.hot], 26, 110)
      label(fx, e.x, e.y - 14, t('ZAP'), INK.sun)
      jolt(0.5, 0.15)
      break
    case 'snap':
      burst(fx, e.x, e.y, [INK.hot, INK.peach, INK.ice], 46, 140)
      bubbles(fx, e.x, e.y, INK.ice, 12)
      burst(fx, TIP.x, TIP.y, [INK.sun, INK.hot], 12, 60)
      jolt(1, 0.5)
      break
    case 'slip':
      bubbles(fx, e.x, e.y, INK.ice, 14)
      label(fx, e.x, e.y - 16, t('IT LEFT'), INK.lilac)
      break
    case 'landed':
      burst(fx, BUCKET.x, BUCKET.y, [KIND_INK[e.kind], INK.sun, INK.ice], 24, 80)
      label(fx, BUCKET.x + 6, BUCKET.y - 12, `+${e.points}`, e.gift ? INK.mint : INK.sun)
      break
    case 'cleared':
      stage.dolphin = 0
      jolt(0, 0.2)
      break
    case 'short':
      jolt(0.4, 0.35)
      break
  }
}

export function settle(stage: Stage, dt: number) {
  stage.shake = Math.max(0, stage.shake - dt * 2.2)
  stage.flash = Math.max(0, stage.flash - dt * 1.6)
  if (stage.dolphin !== null) stage.dolphin = stage.dolphin + dt / 1.7 < 1 ? stage.dolphin + dt / 1.7 : null
}
