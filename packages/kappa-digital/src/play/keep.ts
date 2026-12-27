import type { XpHost } from '@kxb/xp/host'
import { readVillage, type Village } from '../village'

/**
 * Remembering the village. It saves itself, so there is nothing to press: with
 * the account when there is one, in this browser when not. If the host cannot
 * be reached the browser has it, and the player is told which it is.
 */
const NAME = 'Kappa Digital'
const DRAWER = 'kappa-digital:village'
export type Kept = 'account' | 'browser' | 'nowhere'

export class Keeper {
  kept: Kept = 'browser'
  private id: string | undefined
  private version: number | undefined
  private busy = false
  private again: Village | null = null

  constructor(
    private host: XpHost | undefined,
    /** Somebody has played on from this village in another window; theirs is newer. */
    private onNewer: (village: Village) => void,
  ) {}

  async load(): Promise<Village | null> {
    const saves = this.host?.saves
    if (saves) {
      try {
        this.kept = await saves.kept()
        const [mine] = (await saves.list()).filter((one) => one.owned)
        if (mine) {
          const { info, data } = await saves.load(mine.id)
          this.id = info.id
          this.version = info.version
          const village = readVillage(data)
          if (village) return village
        }
        return null
      } catch {
        this.host = undefined
      }
    }
    this.kept = 'browser'
    try {
      return readVillage(JSON.parse(window.localStorage.getItem(DRAWER) ?? 'null'))
    } catch {
      return null
    }
  }

  async save(village: Village): Promise<void> {
    // One at a time: two writes on one version would refuse each other.
    if (this.busy) {
      this.again = village
      return
    }
    this.busy = true
    try {
      await this.write(village)
    } finally {
      this.busy = false
      const { again } = this
      this.again = null
      if (again) void this.save(again)
    }
  }

  private async write(village: Village): Promise<void> {
    const saves = this.host?.saves
    if (!saves) return this.drawer(village)
    try {
      const note = `${village.plants.length} plants, ${village.things.length} things, ${village.shapes.length} shapes`
      const info = await saves.save({ id: this.id, version: this.version, name: NAME, note, data: village })
      this.id = info.id
      this.version = info.version
      this.kept = await saves.kept()
    } catch (error) {
      // By name, not by class: the host may have been bundled apart from us.
      if (error instanceof Error && error.name === 'SaveStale' && this.id) {
        const newer = await saves.load(this.id).catch(() => null)
        const read = newer && readVillage(newer.data)
        if (newer && read) {
          this.version = newer.info.version
          this.again = null
          this.onNewer(read)
          return
        }
      }
      this.drawer(village)
    }
  }
  private drawer(village: Village): void {
    try {
      window.localStorage.setItem(DRAWER, JSON.stringify(village))
      this.kept = 'browser'
    } catch {
      this.kept = 'nowhere'
    }
  }
}
