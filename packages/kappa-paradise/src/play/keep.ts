import { SaveStale, type XpSaves } from '@kxb/xp/host'
import { dayOf, keep, readKept, type Village } from '../village'

/**
 * Where a village is kept between visits.
 *
 * One village per player, written over itself: a place you come back to and
 * not a file you pick from a list. The platform's `saves` holds it - with the
 * account for somebody signed in, in the browser otherwise - and there is a
 * plain copy in this browser as well, for the two moments the platform cannot
 * be relied on: when the page is closing and there is no time to wait for a
 * round trip, and when it cannot be reached at all. Whichever copy was written
 * last is the village.
 */
const NAME = 'Kappa Paradise'
const LOCAL = 'kappa-paradise:village'

export type Where = 'account' | 'browser'

function readLocal(): { village: Village; at: number } | null {
  try {
    const raw = window.localStorage.getItem(LOCAL)
    return raw ? readKept(JSON.parse(raw)) : null
  } catch {
    // Storage that is switched off, or text that is not a village: nothing kept, either way.
    return null
  }
}

/** At once, with no waiting: for a page on its way out. */
export function writeLocal(village: Village, at: number): boolean {
  try {
    window.localStorage.setItem(LOCAL, JSON.stringify(keep(village, at)))
    return true
  } catch {
    return false
  }
}

export class Keeper {
  private id: string | undefined
  private version: number | undefined
  private busy: Promise<Where | null> | null = null

  constructor(private saves: XpSaves | undefined) {}

  /** The village that was left here, and when. Nothing, for somebody new. */
  async find(): Promise<{ village: Village; at: number } | null> {
    const local = readLocal()
    if (!this.saves) return local
    try {
      const mine = (await this.saves.list()).find((one) => one.name === NAME && one.owned)
      if (!mine) return local
      const { info, data } = await this.saves.load(mine.id)
      this.id = info.id
      this.version = info.version
      const kept = readKept(data)
      return kept && (!local || kept.at >= local.at) ? kept : local
    } catch {
      return local
    }
  }

  /** Writes the village. Answers where it went, or nothing if it went nowhere. One at a time: a second call waits for the first. */
  write(village: Village, at: number): Promise<Where | null> {
    const copy = JSON.parse(JSON.stringify(village)) as Village
    const next = (this.busy ?? Promise.resolve(null)).then(() => this.send(copy, at))
    this.busy = next
    return next
  }

  private async send(village: Village, at: number): Promise<Where | null> {
    const local = writeLocal(village, at)
    if (!this.saves) return local ? 'browser' : null
    const write = () => this.saves!.save({ id: this.id, version: this.version, name: NAME, note: `Day ${dayOf(village)} · ${village.shells} shells`, data: keep(village, at) })
    try {
      let info
      try {
        info = await write()
      } catch (error) {
        if (!(error instanceof SaveStale)) throw error
        // Played somewhere else meanwhile. This one is being lived in now, so it is the one that counts.
        const mine = (await this.saves.list()).find((one) => one.id === this.id)
        this.version = mine?.version
        if (!mine) this.id = undefined
        info = await write()
      }
      this.id = info.id
      this.version = info.version
      return (await this.saves.kept()) === 'account' ? 'account' : 'browser'
    } catch {
      return local ? 'browser' : null
    }
  }
}
