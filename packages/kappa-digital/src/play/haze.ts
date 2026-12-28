import { t } from '../german'
import { TREATS, type HazeKind } from '../village'
import type { Office } from './office'

/** Coming up, being there and coming down, for whatever the robot sold. It is over when the tab is: none of it is saved. */
const UP = 2600
const DOWN = 6000
export const LINES: Record<HazeKind, readonly string[]> = {
  weed: ['Everything has a green edge now. It was there all along, it says.', 'You have been looking at that tile for four minutes. It is a good tile.', 'Somewhere, a snack is thinking about you.'],
  lsd: ['The palm tree would like a word. It has been practising.', 'The road is breathing. In, and out. It is very good at it.', 'You can hear purple. It is flat.'],
}

export class Haze {
  private taken: Partial<Record<HazeKind, { from: number; until: number }>> = {}
  private lines = 0

  constructor(private office: Office) {}

  take(kind: HazeKind): void {
    const { office } = this
    const now = Date.now()
    // Another one makes it longer, never stronger.
    const from = this.much(kind, now) > 0 ? now - UP : now
    this.taken[kind] = { from, until: now + TREATS[kind].lasts * 1000 }
    office.sound.play('eat')
    office.burst(TREATS[kind].colour, 40)
    office.show({ hazy: true })
    office.say(t.any(LINES[kind][this.lines++ % 3]))
  }
  /** From zero to one, and back again without a bump. */
  much(kind: HazeKind, now: number): number {
    const one = this.taken[kind]
    if (!one || now >= one.until) return 0
    const share = Math.min(1, (now - one.from) / UP, (one.until - now) / DOWN)
    return share * share * (3 - 2 * share)
  }
  /** A glass of water: everything is over in a moment, wherever somebody is. */
  water(): void {
    const now = Date.now()
    for (const one of Object.values(this.taken)) one.until = Math.min(one.until, now + 1500)
    this.office.sound.play('splash')
    this.office.show({ hazy: false })
    this.office.say(t('One glass of water. The world sits down again.'))
  }
  update(now: number): void {
    if (this.office.read().hazy && Object.values(this.taken).every((one) => one.until <= now)) this.office.show({ hazy: false })
  }
}
