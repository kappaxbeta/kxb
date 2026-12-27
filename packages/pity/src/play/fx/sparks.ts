/**
 * Bits of block, flying.
 *
 * Measured in blocks rather than pixels, like everything in this folder, so an
 * explosion is the same explosion on a phone and on a wall.
 */

export interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  hue: number
  /** Seconds alive. Starts below zero to go off late. */
  age: number
  life: number
  spin: number
}

const GRAVITY = 26
/** Four rows at level twenty must not cost the frame it is celebrating. */
const MOST = 900

export function fly(sparks: Spark[], seconds: number): Spark[] {
  for (const spark of sparks) {
    spark.age += seconds
    if (spark.age < 0) continue
    spark.vy += GRAVITY * seconds
    spark.vx *= 1 - 1.4 * seconds
    spark.x += spark.vx * seconds
    spark.y += spark.vy * seconds
  }
  return sparks.filter(({ age, life }) => age < life).slice(-MOST)
}

const between = (low: number, high: number) => low + Math.random() * (high - low)

/** One block going up, in every direction and mostly out. */
export function burst(x: number, y: number, hue: number, count: number, delay: number): Spark[] {
  return Array.from({ length: count }, () => {
    const angle = between(0, Math.PI * 2)
    const speed = between(3, 17)
    return {
      x: x + between(0.2, 0.8),
      y: y + between(0.2, 0.8),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 6,
      size: between(0.1, 0.34),
      hue: hue + between(-18, 18),
      age: -delay,
      life: between(0.55, 1.25),
      spin: between(-9, 9),
    }
  })
}

/** Dust from under a piece that hit the floor: low, and sideways. */
export function dust(x: number, y: number, hue: number, force: number): Spark[] {
  return Array.from({ length: 2 + Math.round(force * 4) }, () => ({
    x: x + Math.random(),
    y,
    vx: between(-6, 6) * (0.4 + force),
    vy: between(-6, -1) * (0.4 + force),
    size: between(0.05, 0.14),
    hue,
    age: 0,
    life: between(0.25, 0.5),
    spin: 0,
  }))
}
