import type { XpHost, XpSocket } from '@kxb/xp/host'
import { t } from '../german'
import { noDuels, REST, type Rocket, type Village } from '../village'
import { DUEL, readDuel, type DuelWord, type Word } from './duel-wire'
import { newCode, topicOf } from './invite'
import { ASK, BOOM, CLUB, HERE, readBoom, readClub, readFrom, readHere, readParcel, readSay, SAY, SAYINGS, VILLAGE, type Here } from './wire'

/** Somebody else who is here: where they last said they were, and where they are drawn, which follows. */
export interface Guest extends Here {
  at: { x: number; y: number; z: number; face: number }
  says: { text: string; until: number } | null
}
/** As many as fit on the dance floor without anybody losing a wing. */
export const MOST_GUESTS = 7
const WAIT = 9000
const TALKS = 3500

/** What a visitor is shown. Letters, pockets and money are nobody's business. */
export function shown(village: Village): Village {
  return { ...village, bits: 0, pockets: {}, mail: [], sent: [], granted: {}, fond: {}, duel: noDuels() }
}

export interface Doings {
  /** The village as it is now, for whoever has just come in. Only asked of whoever lives here. */
  village(): Village
  /** The one being visited has changed. Only told to a visitor. */
  changed(text: string): void
  club(club: { on: boolean; track: number }): void
  boom(rocket: Rocket): void
  /** Something about a card fight, meant for us and from somebody who is here. */
  duel(word: DuelWord): void
  came(name: string): void
  left(name: string): void
  /** Whoever lives here has shut the gate or gone. */
  over(): void
}

/**
 * The gate. Open, it lets in whoever has the invitation; through somebody
 * else's, it is how a visitor stands in their village.
 *
 * The village belongs to whoever lives in it. They send it, whole, to whoever
 * asks and again when it has changed, and nothing a visitor sends can alter it
 * except the switch in the club. Everybody says for themselves where they are.
 */
export class Gate {
  readonly guests = new Map<string, Guest>()
  code: string | null = null
  /** The one whose village this is, when it is not ours. */
  host: string | null = null
  private socket: XpSocket | null = null
  private me = { id: '', name: '' }
  private since = 0
  private booms = new Map<string, number>()
  private said = ''
  private quiet = 0
  private stale = 0
  private alone = 0

  constructor(
    private xp: XpHost | undefined,
    private doings: Doings,
  ) {}

  get open(): boolean {
    return this.socket !== null
  }
  get visiting(): boolean {
    return this.host !== null
  }
  async who(): Promise<{ id: string; name: string } | null> {
    return (await this.xp?.identity?.current().catch(() => null)) ?? null
  }

  /** Whether somebody without an account can go and see a friend from here. */
  get welcomes(): boolean {
    return this.xp?.identity?.guest !== undefined
  }

  /** `name` is what somebody without an account would like to be called. */
  private async enter(code: string, name?: string): Promise<XpSocket> {
    const me = (await this.who()) ?? (name && this.xp?.identity?.guest ? await this.xp.identity.guest(name) : null)
    if (!me || !this.xp?.network) throw new Error(t('Sign in first to have visitors.'))
    this.shut()
    this.me = me
    const joining = this.xp.network.join(topicOf(code))
    const socket = await Promise.race([joining, new Promise<null>((done) => setTimeout(() => done(null), WAIT))])
    if (!socket) {
      void joining.then((late) => late.leave(), () => {})
      throw new Error(t('The line is dead. Try again in a moment.'))
    }
    this.socket = socket
    this.code = code
    this.said = ''
    this.alone = 0
    return socket
  }

  /** Opens our own gate, with a new invitation. */
  async invite(): Promise<string> {
    const code = newCode()
    const socket = await this.enter(code)
    this.listen(socket)
    socket.on(ASK, (raw) => {
      const from = readFrom(raw)
      if (from) this.send(VILLAGE, { to: from, text: JSON.stringify(shown(this.doings.village())) })
    })
    return code
  }

  /** Goes through somebody else's. Comes back with their village, as text that has not been read yet. */
  async visit(code: string, name?: string): Promise<string> {
    const socket = await this.enter(code, name)
    this.listen(socket)
    const text = await new Promise<string | null>((done) => {
      const ask = () => this.send(ASK, {})
      const again = setInterval(ask, 1500)
      const late = setTimeout(() => finish(null), WAIT)
      const off = socket.on(VILLAGE, (raw) => {
        const parcel = readParcel(raw)
        if (!parcel || (parcel.to && parcel.to !== this.me.id)) return
        this.host = parcel.from
        finish(parcel.text)
      })
      const finish = (found: string | null) => {
        clearInterval(again)
        clearTimeout(late)
        off()
        done(found)
      }
      ask()
    })
    if (text === null) {
      this.shut()
      throw new Error(t('Nobody is at home. The gate is only open while they are playing.'))
    }
    socket.on(VILLAGE, (raw) => {
      const parcel = readParcel(raw)
      // Only from the one who let us in: a second host is somebody pretending.
      if (parcel && parcel.from === this.host && (!parcel.to || parcel.to === this.me.id)) this.doings.changed(parcel.text)
    })
    return text
  }

  private listen(socket: XpSocket): void {
    socket.on(HERE, (raw) => {
      const here = readHere(raw)
      if (!here || here.from === this.me.id) return
      const old = this.guests.get(here.from)
      if (!old && this.guests.size >= MOST_GUESTS) return
      const far = !old || old.place !== here.place || Math.hypot(old.at.x - here.x, old.at.z - here.z) > 4
      this.guests.set(here.from, { ...here, at: far ? { x: here.x, y: here.y, z: here.z, face: here.face } : old.at, says: old?.says ?? null })
      if (old) return
      // Whoever is new has not heard from us either.
      this.said = ''
      this.doings.came(here.name)
    })
    socket.on(SAY, (raw) => {
      const said = readSay(raw)
      const guest = said && this.guests.get(said.from)
      if (said && guest) guest.says = { text: t.any(SAYINGS[said.word]), until: Date.now() + TALKS }
    })
    socket.on(CLUB, (raw) => {
      const club = readClub(raw)
      if (club && (this.guests.has(club.from) || club.from === this.host)) this.doings.club({ on: club.on, track: club.track })
    })
    socket.on(BOOM, (raw) => {
      const boom = readBoom(raw, Date.now())
      const last = boom && (this.booms.get(boom.from) ?? 0)
      // Nobody lights them faster than hands can, whatever they send.
      if (!boom || last === null || !this.guests.has(boom.from) || boom.rocket.at - last < REST * 0.7) return
      this.booms.set(boom.from, boom.rocket.at)
      this.doings.boom(boom.rocket)
    })
    socket.on(DUEL, (raw) => {
      const word = readDuel(raw)
      if (word && word.to === this.me.id && this.guests.has(word.from)) this.doings.duel(word)
    })
    socket.onPeers((peers) => {
      for (const [id, guest] of this.guests) {
        if (peers.some((one) => one.id === id)) continue
        this.guests.delete(id)
        if (id !== this.host) this.doings.left(guest.name)
      }
      this.said = ''
    })
  }
  private send(type: string, payload: object): void {
    this.socket?.send(type, { ...payload, from: this.me.id })
  }
  say(word: number): void {
    this.send(SAY, { word })
  }
  duel(word: Word & { to: string; match: number }): void {
    this.send(DUEL, word)
  }
  boom({ place, x, y, z, seed }: Rocket): void {
    this.send(BOOM, { place, x, y, z, seed })
  }
  club(club: { on: boolean; track: number }): void {
    this.send(CLUB, club)
  }
  /** Our village is not as it was; whoever is looking gets it again once it has stopped changing. */
  touch(): void {
    if (this.socket && !this.host) this.stale = 0.6
  }

  update(dt: number, here: Omit<Here, 'from' | 'name'>): void {
    const { socket } = this
    if (!socket) return
    this.since += dt
    this.quiet += dt
    if (this.since >= 1 / (this.xp?.network?.sendHz ?? 8)) {
      this.since = 0
      const round = (value: number) => Math.round(value * 100) / 100
      const now = { ...here, x: round(here.x), y: round(here.y), z: round(here.z), face: round(here.face) }
      const text = JSON.stringify(now)
      // Somebody who sits still need not say so eight times a second.
      if (text !== this.said || this.quiet > 3) {
        this.said = text
        this.quiet = 0
        this.send(HERE, { ...now, name: this.me.name })
      }
    }
    if (this.stale > 0 && (this.stale -= dt) <= 0 && this.guests.size > 0) this.send(VILLAGE, { to: '', text: JSON.stringify(shown(this.doings.village())) })
    for (const guest of this.guests.values()) {
      const ease = 1 - Math.exp(-dt * 11)
      for (const side of ['x', 'y', 'z'] as const) guest.at[side] += (guest[side] - guest.at[side]) * ease
      guest.at.face = guest.face
      if (guest.says && guest.says.until < Date.now()) guest.says = null
    }
    if (!this.host) return
    // The line may hiccup; a host who has been gone for a while has gone.
    this.alone = socket.peers().some((one) => one.id === this.host) ? 0 : this.alone + dt
    if (this.alone > 5) this.doings.over()
  }

  shut(): void {
    this.socket?.leave()
    this.socket = null
    this.code = null
    this.host = null
    this.guests.clear()
    this.booms.clear()
  }
}
