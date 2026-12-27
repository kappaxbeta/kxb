import { BUILDINGS, cell, doomedBy, DEPOSIT, landOf, refusal, SIDE, TREE, type Planet } from '../sim'
import { isLaid, type Ui } from './ui'

/** Which cells to light up while something is in hand: where it can dig, and whether it fits where it is held. */
export function hintsFor(planet: Planet, ui: Ui): Map<number, 1 | 2 | 3> {
  const hints = new Map<number, 1 | 2 | 3>()
  const { tool, spot, stroke } = ui
  if (!tool || ui.tab !== 'surface') return hints
  if (tool === 'raze') {
    for (const one of doomedBy(planet, stroke.length > 0 ? stroke : spot ? [spot] : [])) {
      const { size } = BUILDINGS[one.kind]
      for (let y = one.y; y < one.y + size; y += 1) for (let x = one.x; x < one.x + size; x += 1) hints.set(cell(x, y), 3)
    }
    return hints
  }
  const field = tool === 'lumber' ? TREE : DEPOSIT[tool]
  if (field !== undefined) landOf(planet).forEach((what, index) => void (what === field && hints.set(index, 1)))
  if (isLaid(tool)) {
    for (const [x, y] of stroke.length > 0 ? stroke : spot ? [spot] : []) hints.set(cell(x, y), refusal(planet, tool, x, y) && !(tool === 'gate') ? 3 : 2)
    return hints
  }
  if (spot) {
    const fits = refusal(planet, tool, spot[0], spot[1]) === null
    const { size } = BUILDINGS[tool]
    for (let y = spot[1]; y < Math.min(SIDE, spot[1] + size); y += 1) for (let x = spot[0]; x < Math.min(SIDE, spot[0] + size); x += 1) hints.set(cell(x, y), fits ? 2 : 3)
  }
  return hints
}
