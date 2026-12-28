import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { Gate, readCode, SAYINGS, type DuelWord, type Here } from '../net'
import { readVillage, type Kind, type Rocket, type Village } from '../village'
import type { Desktop } from './desk'
import type { Office } from './office'

/** What the screens are told about company. */
export interface Company {
  /** Whether there is somebody to be, and so anybody to invite. `null` until that is known. */
  known: boolean | null
  /** Nobody is signed in, and a friend can be visited all the same. */
  pass: boolean
  busy: string | null
  trouble: string | null
  /** Our own gate is open, and this opens it. */
  code: string | null
  /** Whose village this is, when it is not ours. */
  host: string | null
  names: string[]
}
export const NOBODY: Company = { known: null, pass: false, busy: null, trouble: null, code: null, host: null, names: [] }

/** Friends: letting them in, and going to see them. */
export class Visits {
  readonly gate: Gate
  /** Our own village and who we are in it, while we are in somebody else's. */
  private own: { village: Village; me: { kind: Kind; colour: string } } | null = null

  constructor(
    host: XpHost | undefined,
    private office: Office,
    /** Puts another village under the player's feet: with them at its pier, or where they already stand. */
    private swap: (village: Village, how: 'arrive' | 'stay' | 'home') => void,
    private light: (rocket: Rocket) => void,
    private duel: (word: DuelWord) => void,
  ) {
    this.gate = new Gate(host, {
      village: () => office.village(),
      changed: (text) => {
        const village = this.read(text)
        if (village) this.swap(village, 'stay')
      },
      club: ({ on, track }) => {
        Object.assign(office.village().club, { on, track })
        office.sound.play('turn')
        // A visitor's switch is still our switch, so ours is what everybody is sent.
        office.changed()
      },
      boom: (rocket) => this.light(rocket),
      duel: (word) => this.duel(word),
      came: (name) => {
        office.sound.play('bar')
        this.tell()
        if (!this.gate.visiting) office.say(t('{name} is here!', { name }))
      },
      left: (name) => {
        office.sound.play('close')
        this.tell()
        office.say(t('{name} has gone home.', { name }))
      },
      over: () => {
        this.leave()
        office.say(t('Their gate has closed, and you are back in your own village.'))
      },
    })
  }
  get away(): boolean {
    return this.own !== null
  }
  /** Our own village, wherever we are. */
  get mine(): Village {
    return this.own?.village ?? this.office.village()
  }
  /** Who we are, wherever that is. */
  get me(): { kind: Kind; colour: string } {
    return this.own?.me ?? this.office.village().me
  }

  private read(text: string): Village | null {
    try {
      return readVillage(JSON.parse(text))
    } catch {
      return null
    }
  }
  private tell(part: Partial<Company> = {}): void {
    const { company } = this.office.read()
    const names = [...this.gate.guests.values()].filter((one) => one.from !== this.gate.host).map((one) => one.name)
    const host = this.gate.visiting ? (this.gate.guests.get(this.gate.host!)?.name ?? company.host ?? t('a friend')) : null
    this.office.show({ company: { ...company, code: this.gate.visiting ? null : this.gate.code, host, names, ...part } })
  }
  /** Finds out whether anybody is signed in. Asked when the window is opened, because that can change. */
  async look(): Promise<void> {
    const me = await this.gate.who()
    this.tell({ known: me !== null, pass: me === null && this.gate.welcomes, trouble: null })
  }
  private async attempt(busy: string, what: () => Promise<void>): Promise<void> {
    if (this.office.read().company.busy) return
    this.tell({ busy, trouble: null })
    let trouble: string | null = null
    try {
      await what()
    } catch (error) {
      trouble = error instanceof Error ? error.message : t('That did not work.')
      this.office.sound.play('no')
    }
    this.tell({ busy: null, trouble })
  }

  invite(): Promise<void> {
    return this.attempt('OPENING THE GATE', async () => {
      await this.gate.invite()
      this.office.sound.play('door')
    })
  }
  close(): void {
    this.gate.shut()
    this.office.sound.play('close')
    this.tell()
  }
  visit(typed: string, name?: string): Promise<void> {
    return this.attempt('ON THE WAY', async () => {
      const code = readCode(typed)
      if (!code) throw new Error(t('That is not an invitation. It has ten letters and numbers.'))
      if (this.away) this.leave()
      const village = this.read(await this.gate.visit(code, name))
      if (!village) {
        this.gate.shut()
        throw new Error(t('Their village cannot be read. It may be from a newer version of the game.'))
      }
      const own = this.office.village()
      this.own = { village: own, me: { ...own.me } }
      this.swap(village, 'arrive')
      this.office.sound.play('door')
      this.tell()
    })
  }
  /** Back home. */
  leave(): void {
    this.gate.shut()
    if (this.own) {
      const { village } = this.own
      this.own = null
      this.swap(village, 'home')
      this.office.sound.play('door')
    }
    this.tell({ host: null })
  }

  say(word: number): void {
    this.gate.say(word)
    this.office.sound.play('talk')
    this.office.show({ said: { text: t.any(SAYINGS[word]), until: Date.now() + 3500 }, panel: null } satisfies Partial<Desktop>)
  }
  /** The switch or the record, for everybody who is here. */
  club(club: Village['club']): void {
    Object.assign(this.office.village().club, club)
    this.gate.club(club)
    this.office.changed()
  }
  update(dt: number, here: Omit<Here, 'from' | 'name' | 'kind' | 'colour'>): void {
    this.gate.update(dt, { ...here, ...this.me })
  }
}
