/** Things that have left a car and are on the road by themselves. */
export type Shot = {
  id: string
  kind: 'pulse' | 'seeker' | 'mine'
  by: string
  /** Metres driven, like a car's. */
  s: number
  x: number
  /** Metres a second along the road, and across it. */
  speed: number
  drift: number
  /** Who a seeker is after. */
  prey: string | null
  age: number
}

export const LASTS: Record<Shot['kind'], number> = { pulse: 5, seeker: 9, mine: 45 }
export const REACH: Record<Shot['kind'], { long: number; wide: number }> = {
  pulse: { long: 3.2, wide: 1.9 },
  seeker: { long: 3.4, wide: 1.8 },
  mine: { long: 2.4, wide: 1.8 },
}
