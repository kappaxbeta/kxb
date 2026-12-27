/**
 * The top of the water: a row of points on springs, each pulling its
 * neighbours, with a slow swell underneath. Whatever goes through it leaves
 * rings that travel, so a cast is still visible at the far edge a second later.
 */
const COUNT = 90
const SPRING = 60
const SPREAD = 900
const DAMP = 2.2

export interface Surface {
  y: Float32Array
  v: Float32Array
}

export const makeSurface = (): Surface => ({ y: new Float32Array(COUNT), v: new Float32Array(COUNT) })

/** Push it down (or, negative, up) around a place, given as 0 to 1 across. */
export function poke(s: Surface, at: number, force: number) {
  const middle = at * (COUNT - 1)
  for (let i = 0; i < COUNT; i++) s.v[i] += force * Math.exp(-(((i - middle) / 1.8) ** 2))
}

export function moveSurface(s: Surface, dt: number) {
  // Two half steps: at one, a slow frame makes the springs argue.
  for (let half = 0; half < 2; half++) {
    const t = dt / 2
    for (let i = 0; i < COUNT; i++) {
      const left = s.y[Math.max(0, i - 1)]
      const right = s.y[Math.min(COUNT - 1, i + 1)]
      s.v[i] += ((left + right - 2 * s.y[i]) * SPREAD - s.y[i] * SPRING - s.v[i] * DAMP) * t
    }
    for (let i = 0; i < COUNT; i++) s.y[i] += s.v[i] * t
  }
}

const swell = (x: number, clock: number) => Math.sin(x * 0.045 + clock * 1.1) * 1.1 + Math.sin(x * 0.11 - clock * 1.7) * 0.5

/** The waterline as points, left to right. */
export function waterline(s: Surface, width: number, clock: number): { x: number; y: number }[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const x = (i / (COUNT - 1)) * width
    return { x, y: swell(x, clock) + s.y[i] }
  })
}
