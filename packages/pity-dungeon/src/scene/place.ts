import { SIZE, type Spot } from '../rules'

/** Between the rules' tiles and the picture's metres. A tile is one of each. */
const HALF = (SIZE - 1) / 2
export const X = (x: number) => x - HALF
export const Z = (y: number) => y - HALF
export const spotAt = (x: number, z: number): Spot => ({ x: Math.round(x + HALF), y: Math.round(z + HALF) })
export const EDGE = SIZE / 2
