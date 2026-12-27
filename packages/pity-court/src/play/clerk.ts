import type { XpHost } from '@kxb/xp/host'
import type { Card } from '../cases'
import { advance, choose, closeSession, giveUp, goOn, openSession, playCard, say, start, type Session } from '../net'
import { hasPlayed, LETTERS } from '../rules'
import { openLine } from './line'
import { createSound } from './sound'
import { readView, same, type View } from './view'

/**
 * The clerk: the session, the noise and what is on your page, held together
 * outside React. The screens read a still copy (./view) and call the verbs
 * below; nothing else is React's business.
 */
export type Desk = {
  /** `alone` has no room to be in; `lost` had one and could not reach it. */
  line: 'finding' | 'alone' | 'lost' | 'open'
  view: View | null
  /** What is typed and not handed in: nobody else has seen it. */
  drafts: readonly [string, string]
  muted: boolean
}

/**
 * A timer and not animation frames: frames stop the moment somebody looks at
 * another tab, and with them the evening of everybody whose court runs there.
 */
const EVERY = 100
/** Whatever is on the page goes in as the clock runs out. Nobody loses a joke to a slow thumb. */
const LAST = 0.6
const BLANK = ['', ''] as const

export class Clerk {
  private session: Session | null = null
  private sound = createSound()
  private desk: Desk
  private listeners = new Set<() => void>()
  private hidden = new Set<string>()
  private begun = false
  private page = ''
  private at = 0

  constructor(private host: XpHost | null, private topic: string, private seed: number) {
    this.desk = { line: host ? 'finding' : 'alone', view: null, drafts: BLANK, muted: false }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  read = (): Desk => this.desk
  private set(change: Partial<Desk>): void {
    this.desk = { ...this.desk, ...change }
    for (const listener of this.listeners) listener()
  }

  open(): () => void {
    let gone = false
    void this.join(() => gone)
    this.at = performance.now()
    const timer = window.setInterval(() => this.tick(), EVERY)
    return () => {
      gone = true
      window.clearInterval(timer)
      this.sound.close()
      this.hangUp()
    }
  }

  /** Also when the page goes away for good, so the others do not wait to find out. */
  hangUp(): void {
    if (this.session) closeSession(this.session)
    this.session = null
  }

  private async join(gone: () => boolean): Promise<void> {
    const { host } = this
    if (!host) return
    const me = await host.identity.current().catch(() => null)
    const socket = me ? await openLine(host, this.topic) : null
    if (gone()) return socket?.leave()
    if (!me || !socket) return this.set({ line: 'lost' })
    this.session = openSession({ me: { id: me.id, name: me.name }, socket, seed: this.seed })
    this.session.begun = this.begun
    this.set({ line: 'open', view: readView(this.session, this.hidden) })
  }

  private tick(): void {
    const now = performance.now()
    const elapsed = (now - this.at) / 1000
    this.at = now
    const { session } = this
    if (!session) return
    advance(session, elapsed)
    this.turnPage(session)
    this.inTime(session)
    this.look()
  }

  /** Shows the screens what changed, if anything did. */
  private look(): void {
    if (!this.session) return
    const view = readView(this.session, this.hidden)
    const was = this.desk.view
    if (was && same(was, view)) return
    this.set({ view })
    if (was) this.noise(was, view)
  }

  /** A new case is an empty page, unless there is already something of mine in it. */
  private turnPage({ court, mine }: Session): void {
    const page = `${court.serial} ${court.trial?.no ?? 0}`
    if (page === this.page) return
    this.page = page
    this.set({ drafts: [mine.texts[0] ?? '', mine.texts[1] ?? ''] })
  }

  private inTime(session: Session): void {
    const { court, mine, me } = session
    const { trial } = court
    if (!trial || court.phase !== 'writing' || court.left > LAST || mine.texts.length > 0) return
    if (hasPlayed(trial, me.id, 'note') !== trial.late) return
    if (this.desk.drafts.some((one) => one.trim())) say(session, [...this.desk.drafts])
  }

  private noise(was: View, now: View): void {
    const { sound } = this
    if (now.phase !== was.phase || now.no !== was.no) {
      if (now.phase === 'charge') sound.gavel()
      else if (now.phase === 'verdict') sound.verdict(now.verdict?.free ?? false)
      else if (now.phase === 'done') sound.over()
      else sound.paper()
    } else if (now.phase === 'reading' && now.shown !== was.shown) sound.paper()
    if (now.plays.length > was.plays.length) sound.card()
    const waiting = (now.phase === 'writing' && now.writing.may && !now.handedIn) || (now.phase === 'voting' && now.vote < 0)
    if (waiting && now.left !== was.left && now.left > 0 && now.left <= 10) sound.tick(now.left <= 3)
  }

  // --- what the screens can do ----------------------------------------------

  /** Something outside the game says go. */
  begin(): void {
    this.begun = true
    if (this.session) this.session.begun = true
  }
  start = (): void => this.press(start)
  giveUp = (): void => this.press(giveUp)
  goOn = (): void => this.press(goOn)

  draft = (page: 0 | 1, text: string): void => {
    const { drafts } = this.desk
    // A little over is let through, so that it can be seen to be too long; the court cuts it anyway.
    const kept = text.replace(/\n/g, ' ').slice(0, LETTERS * 2)
    this.set({ drafts: page === 0 ? [kept, drafts[1]] : [drafts[0], kept] })
  }
  handIn = (): void => {
    const { session, desk } = this
    if (!session || !desk.drafts.some((one) => one.trim())) return
    this.sound.wake()
    this.sound.handIn()
    say(session, [...desk.drafts])
    this.look()
  }
  takeBack = (): void => this.press((session) => say(session, []))
  vote = (exhibit: number): void => this.press((session) => choose(session, exhibit))
  play = (card: Card): void => this.press((session) => void playCard(session, card))

  /** On this screen only, and only for this visit: nothing about it is sent or kept. */
  hide = (id: string): void => {
    if (!this.hidden.delete(id)) this.hidden.add(id)
    this.look()
  }
  /** The same, for an excuse whose writer is still a secret: it goes, and does not say whose it was. */
  hideExhibit = (index: number): void => {
    const by = this.session?.court.trial?.excuses[index]?.by
    if (by && by !== this.session?.me.id && !this.hidden.has(by)) this.hide(by)
  }

  mute = (): void => {
    this.sound.wake()
    this.sound.loud(this.desk.muted)
    this.set({ muted: !this.desk.muted })
  }

  private press(what: (session: Session) => void): void {
    this.sound.wake()
    this.sound.click()
    if (!this.session) return
    what(this.session)
    // At once, and not at the next tick: a button answers when it is pressed.
    this.look()
  }
}
