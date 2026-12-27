import { between, pick, type Random } from './random'
import { apart, type Road } from './road'

/**
 * What is standing on the road: boosters and item boxes.
 *
 * A booster always waits at the foot of a looping, on both sides, because
 * going up one slowly is the only way to make it boring. The rest are spread
 * around with enough room that two are a decision rather than a carpet.
 */

export type Pad = { s: number; x: number }
export type Box = { s: number; x: number }

export const PAD_LONG = 9
export const PAD_WIDE = 3.6
const ROW = [-5.4, -1.8, 1.8, 5.4]
const LANES = [-4.6, 0, 4.6]

export function furnish(random: Random, road: Road): { pads: Pad[]; boxes: Box[] } {
  const { length, step, stunt, count } = road
  const pads: Pad[] = []
  const boxes: Box[] = []
  const free = (s: number, room: number) =>
    s > 60 && s < length - 40 && [...pads, ...boxes].every((one) => Math.abs(apart(length, one.s, s)) > room)

  for (let index = 0; index < count; index += 1) {
    if (stunt[index] === 'loop' && stunt[(index - 1 + count) % count] !== 'loop') {
      const s = index * step - 26
      pads.push({ s, x: -4 }, { s, x: 4 })
    }
  }
  const rows = Math.max(4, Math.round(length / 420))
  for (let index = 0; index < rows; index += 1) {
    const wish = ((index + 0.45) / rows) * length
    for (const shift of [0, 24, -24, 48, -48, 72]) {
      if (!free(wish + shift, 24)) continue
      boxes.push(...ROW.map((x) => ({ s: wish + shift, x })))
      break
    }
  }
  const wanted = pads.length + Math.round(length / 230)
  for (let tries = 0; tries < 200 && pads.length < wanted; tries += 1) {
    const s = between(random, 80, length - 60)
    if (free(s, 62)) pads.push({ s, x: pick(random, LANES) })
  }
  return { pads, boxes }
}
