import { give, have, lastsUntil, MOST_ROCKETS, REST, TREATS, type Place, type Rocket, type TreatKind, type Village } from '../village'
import type { Haze } from './haze'
import type { Office } from './office'

export type Counts = Record<TreatKind, number>
export const countsOf = (village: Village): Counts => Object.fromEntries((Object.keys(TREATS) as TreatKind[]).map((kind) => [kind, have(village, `treat:${kind}`)])) as Counts

/** What the robot sold, wherever its owner is: at home, in the club, or in somebody else's village altogether. */
export class Stash {
  rockets: Rocket[] = []
  private last = 0

  constructor(
    private office: Office,
    private haze: Haze,
    private lend: {
      /** The player's own village, which has their own pockets in it, wherever they are standing. */
      mine(): Village
      /** The spot in front of them. */
      ahead(): { place: Place; x: number; y: number; z: number }
      /** Tells everybody who is here. */
      lit(rocket: Rocket): void
      keep(): void
    },
  ) {}

  use(kind: TreatKind): void {
    const { office } = this
    const mine = this.lend.mine()
    const now = Date.now()
    if (have(mine, `treat:${kind}`) < 1) return
    if (kind === 'firework') {
      if (now - this.last < REST) return
      this.last = now
      const rocket: Rocket = { id: now, ...this.lend.ahead(), at: now, seed: Math.floor(Math.random() * 1000) }
      this.light(rocket)
      this.lend.lit(rocket)
    } else this.haze.take(kind)
    give(mine, `treat:${kind}`, -1)
    office.empty()
    office.changed()
    this.lend.keep()
  }
  /** Ours, or a friend's. */
  light(rocket: Rocket): void {
    if (this.rockets.length >= MOST_ROCKETS) return
    this.rockets.push(rocket)
    this.office.sound.firework()
  }
  update(now: number): void {
    if (this.rockets.some((one) => lastsUntil(one) < now)) this.rockets = this.rockets.filter((one) => lastsUntil(one) >= now)
  }
}
