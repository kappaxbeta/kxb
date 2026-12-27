import { expect, it } from 'bun:test'
import { begin, HALF, type Planet } from '../sim'
import { aimed } from './aim'

const street = (planet: Planet, x: number, y: number) => {
  planet.buildings.push({ id: 9000 + x, kind: 'street', x, y, level: 1, hp: 10, work: 0, cool: 0, staff: -1 })
  planet.built += 1
}

it('takes a tap just beside a street for the street, and one further off for bare ground', () => {
  const [planet] = begin({ seed: 7919, mode: 'solo', level: 'fair', lords: 1, names: ['ANN'] }).planets
  planet.buildings = []
  const [x, y] = [HALF, HALF + 6]
  street(planet, x, y)
  expect(aimed(planet, x + 0.5, y + 0.5)).toEqual([x, y])
  expect(aimed(planet, x + 0.5, y + 1.5)).toEqual([x, y])
  expect(aimed(planet, x + 0.5, y + 1.9)).toEqual([x, y + 1])
  // Two streets side by side: a hit stays where it hit.
  street(planet, x + 1, y)
  expect(aimed(planet, x + 1.05, y + 0.5)).toEqual([x + 1, y])
})
