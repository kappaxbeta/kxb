import type { Wheel } from '../race'

/**
 * Everything a hand can do, whatever it is holding, boiled down to a wheel.
 *
 * Keys and a thumb write into one `Hands`, and a gamepad (./gamepad) is a bit of both; once a frame that is
 * turned into what the car is told. A key is all or nothing, so it winds the
 * wheel rather than snapping it; a thumb already knows how far it means.
 */
export type Hands = {
  held: Set<string>
  /** Where the thumb is, on glass or on a stick, -1 to 1. Null when it is on neither. */
  thumb: number | null
  thumbDrift: boolean
  thumbUse: boolean
  /** Glass has no pedal: with a thumb the gas is always down. */
  glass: boolean
  wound: number
}

export const newHands = (): Hands => ({ held: new Set(), thumb: null, thumbDrift: false, thumbUse: false, glass: false, wound: 0 })

const KEYS: Record<string, string> = {
  ArrowUp: 'gas',
  KeyW: 'gas',
  ArrowDown: 'brake',
  KeyS: 'brake',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'drift',
  ShiftLeft: 'drift',
  ShiftRight: 'drift',
  KeyE: 'use',
  KeyX: 'use',
  Enter: 'use',
  ControlLeft: 'use',
  KeyC: 'back',
  KeyB: 'back',
}
export const actionOf = (code: string): string | undefined => KEYS[code]

/** Writes the wheel. Returns whether the driver is looking over their shoulder. */
export function steer(hands: Hands, wheel: Wheel, dt: number): boolean {
  const { held } = hands
  const wants = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
  // Back to the middle faster than away from it: letting go should feel like letting go.
  const rate = wants === 0 || Math.sign(wants) !== Math.sign(hands.wound) ? 11 : 6.5
  const step = rate * dt
  hands.wound += Math.max(-step, Math.min(step, wants - hands.wound))

  wheel.steer = hands.thumb ?? hands.wound
  wheel.brake = held.has('brake')
  wheel.gas = !wheel.brake && (held.has('gas') || hands.glass)
  wheel.drift = held.has('drift') || hands.thumbDrift
  wheel.use = held.has('use') || hands.thumbUse
  return held.has('back')
}

export function dropAll(hands: Hands): void {
  hands.held.clear()
  hands.thumb = null
  hands.thumbDrift = false
  hands.thumbUse = false
}
