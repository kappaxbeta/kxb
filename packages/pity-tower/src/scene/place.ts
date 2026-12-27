import { HIGH, WIDE } from '../sim'

/** From the board's cells to the scene's ground, whose middle is the board's. */
export const X = (x: number): number => x - (WIDE - 1) / 2
export const Z = (y: number): number => y - (HIGH - 1) / 2
export const cellX = (x: number): number => x + (WIDE - 1) / 2
export const cellY = (z: number): number => z + (HIGH - 1) / 2
