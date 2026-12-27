import type { Wheel } from '../race'

/**
 * Everything a hand can do, whatever it is holding, boiled down to a wheel.
 *
 * Keys, a thumb and a gamepad all write into one `Hands`; once a frame that is
 * turned into what the car is told. A key is all or nothing, so it winds the
 * wheel rather than snapping it; a thumb already knows how far it means.
 */
export type Hands = {
  held: Set<string>
  /** Where the thumb is, -1 to 1, or null when it is off the glass. */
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
  const pad = gamepad()
  const wants = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
  // Back to the middle faster than away from it: letting go should feel like letting go.
  const rate = wants === 0 || Math.sign(wants) !== Math.sign(hands.wound) ? 11 : 6.5
  const step = rate * dt
  hands.wound += Math.max(-step, Math.min(step, wants - hands.wound))

  const analogue = hands.thumb ?? (pad && Math.abs(pad.steer) > 0.12 ? pad.steer : null)
  wheel.steer = analogue ?? hands.wound
  wheel.brake = held.has('brake') || (pad?.brake ?? false)
  wheel.gas = !wheel.brake && (held.has('gas') || hands.glass || (pad?.gas ?? false))
  wheel.drift = held.has('drift') || hands.thumbDrift || (pad?.drift ?? false)
  wheel.use = held.has('use') || hands.thumbUse || (pad?.use ?? false)
  return held.has('back') || (pad?.back ?? false)
}

export function dropAll(hands: Hands): void {
  hands.held.clear()
  hands.thumb = null
  hands.thumbDrift = false
  hands.thumbUse = false
}

function gamepad() {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return null
  const pad = navigator.getGamepads().find((one) => one?.connected && one.mapping === 'standard')
  if (!pad) return null
  const down = (index: number) => pad.buttons[index]?.pressed ?? false
  return {
    steer: down(14) ? -1 : down(15) ? 1 : (pad.axes[0] ?? 0),
    gas: down(0) || down(7),
    brake: down(1) || down(6),
    drift: down(5),
    use: down(2) || down(4),
    back: down(3),
  }
}
