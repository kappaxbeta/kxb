import { takePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { advance, closeSession, mine, nightOf, openSession, point, putItDown, start, takeJob, type Session } from '../net'
import { guess, type Cue, type Job } from '../rules'
import { Stage } from '../scene'
import { padSheet } from './gamepad'
import { giveHands } from './hands'
import { deafSocket, openLine } from './line'
import { bye, headline, hmm, sorry } from './lines'
import { createSound } from './sound'
import { readView, same, type View } from './view'

/**
 * The game while it is being played: the session, the picture, the noise and
 * the hands, held together outside React. The screens read a still copy
 * (./view) and call the verbs below; nothing else is React's business.
 */
export type News = { id: number; text: string }
export type Desktop = {
  /** `alone` has no room to be in; `lost` had one and could not reach it. */
  line: 'finding' | 'alone' | 'lost' | 'open'
  view: View | null
  news: News[]
  muted: boolean
}

const VIEW_EVERY = 0.1
const NEWS_FOR = 4500

export class Crew {
  private session: Session | null = null
  private cover: Session | null = null
  private stage: Stage | null = null
  private sound = createSound()
  private desktop: Desktop
  private listeners = new Set<() => void>()
  private viewIn = 0
  private newsId = 0
  private timers = new Set<number>()
  private begun = false

  constructor(private host: XpHost | null, private topic: string, private seed: number) {
    this.desktop = { line: host ? 'finding' : 'alone', view: null, news: [], muted: false }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  read = (): Desktop => this.desktop
  private set(change: Partial<Desktop>): void {
    this.desktop = { ...this.desktop, ...change }
    for (const listener of this.listeners) listener()
  }

  /** Throws where there is no WebGL. */
  open(element: HTMLElement): () => void {
    const stage = new Stage(element)
    this.stage = stage
    // Something to look at behind the cover until there is a room, or instead of one.
    this.cover = openSession({ me: { id: 'nobody', name: '' }, socket: deafSocket(), seed: this.seed })
    this.cover.heist.thieves = []
    stage.session = this.cover
    stage.onFrame = (elapsed) => this.frame(elapsed)
    const letGo = giveHands(element, {
      walk: (x, y) => this.walk(x, y),
      tap: (x, y) => this.tap(x, y),
      drop: () => this.drop(),
      touched: () => this.sound.wake(),
    })
    const unplug = takePad(padSheet({ over: element, read: this.read, walk: (x, y) => this.walk(x, y), tap: (x, y) => this.tap(x, y) }))
    let gone = false
    void this.join(() => gone)
    return () => {
      gone = true
      unplug()
      letGo()
      stage.dispose()
      this.stage = null
      this.sound.close()
      for (const timer of this.timers) window.clearTimeout(timer)
      this.timers.clear()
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
    if (this.stage) this.stage.session = this.session
    this.set({ line: 'open', view: readView(this.session) })
  }

  private frame(elapsed: number): void {
    const { session } = this
    if (!session) {
      if (this.cover) guess(this.cover.heist, Math.min(0.1, elapsed))
      return
    }
    for (const cue of advance(session, elapsed)) this.hear(session, cue)
    const me = mine(session)
    const { heist } = session
    this.sound.tense(me && me.held < 0 ? me.meter : 0, heist.alarm >= 0 && heist.phase === 'night', elapsed)
    this.viewIn -= elapsed
    if (this.viewIn > 0) return
    this.viewIn = VIEW_EVERY
    const view = readView(session)
    if (!this.desktop.view || !same(this.desktop.view, view)) this.set({ view })
  }

  private hear(session: Session, cue: Cue): void {
    this.sound.cue(cue, session.me.id)
    const { heist } = session
    if (cue.type === 'caught') this.stage?.say(cue.guard, sorry(heist, cue.guard), 4)
    if (cue.type === 'freed') this.stage?.say(cue.guard, bye(heist, cue.guard))
    if (cue.type === 'spotted') {
      const thief = heist.thieves.find((one) => one.id === cue.who)
      const by = heist.guards.reduce((best, guard, index) => (thief && away(guard, thief) < away(heist.guards[best], thief) ? index : best), 0)
      this.stage?.say(by, hmm(heist), 1.2)
    }
    const text = headline(cue, heist, nightOf(session), session.me.id)
    if (text) this.tell(text)
  }

  private tell(text: string): void {
    const item = { id: (this.newsId += 1), text }
    this.set({ news: [...this.desktop.news, item].slice(-3) })
    const timer = window.setTimeout(() => {
      this.timers.delete(timer)
      this.set({ news: this.desktop.news.filter((one) => one !== item) })
    }, NEWS_FOR)
    this.timers.add(timer)
  }

  // --- what the screens can do ----------------------------------------------

  /** Something outside the game says go. */
  begin(): void {
    this.begun = true
    if (this.session) this.session.begun = true
  }
  start(): void {
    this.sound.wake()
    this.sound.click()
    if (this.session) start(this.session)
  }
  take(job: Job): void {
    this.sound.wake()
    this.sound.click()
    if (this.session) takeJob(this.session, job)
  }
  drop(): void {
    if (this.session) putItDown(this.session)
  }
  mute(): void {
    this.sound.wake()
    this.sound.loud(this.desktop.muted)
    this.set({ muted: !this.desktop.muted })
  }
  private walk(x: number, y: number): void {
    if (this.session) this.session.wish = { x, y }
  }
  private tap(x: number, y: number): void {
    const spot = this.stage?.pick(x, y)
    if (spot && this.session) point(this.session, spot.x, spot.y)
  }
}

const away = (one: { x: number; y: number }, other: { x: number; y: number }): number => Math.hypot(one.x - other.x, one.y - other.y)
