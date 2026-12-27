import { cell, SIDE, type Planet } from '../sim'

/**
 * The people in the streets. Nobody in the rules walks to work; these are drawn
 * because a city with nobody in it is a model railway. They keep to the
 * streets, turn at corners and turn round at dead ends.
 */
type Walker = { x: number; y: number; dx: number; dy: number; t: number; pace: number }
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const
const MOST = 70

export class Walkers {
  readonly all: Walker[] = []
  private streets: [number, number][] = []
  private paved = new Set<number>()

  /** Call whenever something was built. Somebody whose street has gone starts again elsewhere. */
  lay(planet: Planet): void {
    this.streets = planet.buildings.filter((one) => one.kind === 'street' || one.kind === 'gate').map((one) => [one.x, one.y])
    this.paved = new Set(this.streets.map(([x, y]) => cell(x, y)))
  }

  update(people: number, dt: number): void {
    const want = this.streets.length === 0 ? 0 : Math.min(MOST, Math.round(people * 0.8), this.streets.length * 2)
    this.all.length = Math.min(this.all.length, want)
    while (this.all.length < want) {
      const [x, y] = this.streets[Math.floor(Math.random() * this.streets.length)]
      this.all.push({ x, y, dx: 0, dy: 0, t: 1, pace: 0.5 + Math.random() * 0.5 })
    }
    for (const one of this.all) {
      one.t += dt * one.pace
      if (one.t < 1) continue
      one.t = 0
      one.x += one.dx
      one.y += one.dy
      if (!this.on(one.x, one.y)) [one.x, one.y] = this.streets[Math.floor(Math.random() * this.streets.length)]
      const ways = WAYS.filter(([dx, dy]) => this.on(one.x + dx, one.y + dy))
      const ahead = ways.filter(([dx, dy]) => dx !== -one.dx || dy !== -one.dy)
      const [dx, dy] = (ahead.length > 0 ? ahead : ways)[Math.floor(Math.random() * Math.max(1, (ahead.length > 0 ? ahead : ways).length))] ?? [0, 0]
      one.dx = dx
      one.dy = dy
    }
  }

  private on(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < SIDE && y < SIDE && this.paved.has(cell(x, y))
  }
}
