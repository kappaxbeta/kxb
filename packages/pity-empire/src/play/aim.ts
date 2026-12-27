import { inside, SIDE, standing, type Planet } from '../sim'

/** How far beside a thing a tap may land and still mean it, in cells. */
const SLACK = 0.7

/**
 * The cell somebody means to tear down when they point here.
 *
 * A street is one cell wide, and on a phone that is less than a fingertip. So
 * bare ground hands the tap on to the nearest thing just beside it, while a
 * tap that hits something is never argued with.
 */
export function aimed(planet: Planet, x: number, y: number): [number, number] {
  const fit = (value: number) => Math.max(0, Math.min(SIDE - 1, Math.floor(value)))
  const here: [number, number] = [fit(x), fit(y)]
  if (standing(planet, ...here)) return here
  let best = here
  let least = SLACK
  for (let j = here[1] - 1; j <= here[1] + 1; j += 1) {
    for (let i = here[0] - 1; i <= here[0] + 1; i += 1) {
      if (!inside(i, j) || !standing(planet, i, j)) continue
      const far = Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1))
      if (far < least) [best, least] = [[i, j], far]
    }
  }
  return best
}
