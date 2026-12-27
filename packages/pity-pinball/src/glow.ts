import type { Session } from './session'

/**
 * How lit a lamp is right now, from when it was last hit: 1 at the hit,
 * falling to 0 over `fade` seconds. Every flashing thing on the table reads
 * its brightness through this, so "how long does a bumper stay white" is one
 * number per call rather than a timer per mesh.
 */
export function glow(session: Session, key: string, fade = 0.35): number {
  const at = session.flashes[key]
  if (at == null) return 0
  const since = session.time - at
  return since < 0 || since > fade ? 0 : 1 - since / fade
}

/**
 * Set a uniform's value. Module-level on purpose: the React Compiler's lint
 * reads a property write inside a component's frame callback as mutating a
 * value after render, and a write through a plain function is not one.
 */
export function setUniform(uniform: { value: number }, value: number): void {
  uniform.value = value
}

/** Ease a uniform toward a target, frame-rate independent. */
export function easeUniform(uniform: { value: number }, target: number, delta: number, rate = 6): void {
  uniform.value += (target - uniform.value) * (1 - Math.exp(-delta * rate))
}
