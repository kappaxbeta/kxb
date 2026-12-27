import { huddles, roomAt, solve, tilt, together, type Dir, type Room, type Tilted } from '../rules'
import { Stage, type Margins } from '../scene'
import { fell, hello } from './lines'
import { ShowReel } from './show-reel'
import { keepShelf, readShelf, type Shelf } from './shelf'
import { createSound } from './sound'
import { first, type View } from './view'

/**
 * The game as the screens see it, held together outside React.
 *
 * A tilt is carried out and saved at once; the slide that is watched afterwards
 * is only the picture of it. One more tilt may be asked for while they are still
 * sliding, and is done when they have stopped.
 */
/** How long the end is looked at before a card goes over it, and how long somebody is under water. */
const LINGER = 1250
const UNDER = 620

export class Desk {
  private readonly sound = createSound()
  private stage: Stage | null = null
  private reel: ShowReel | null = null
  private view: View
  private readonly still: View
  private room: Room
  /** Where everybody stood, tilt by tilt. The last one is now. */
  private past: (readonly number[])[]
  private waiting: Dir | null = null
  private sliding = false
  /** On their way into the water: a tilt that will turn out not to have happened. */
  private falling = false
  /** The one after this, grown while somebody is looking at the card. */
  private ready: Room | null = null
  private splashes = 0
  private hellos = 0
  private listeners = new Set<() => void>()
  private timers = new Map<string, number>()

  constructor() {
    this.room = roomAt(1)
    this.past = [this.room.start]
    this.view = this.still = first(this.room)
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }
  read = (): View => this.view
  /** The same as the first drawing on the server, whatever is on this browser's shelf. */
  blank = (): View => this.still

  /** Throws where there is no WebGL. */
  open(element: HTMLElement): () => void {
    this.stage = new Stage(element)
    this.reel = new ShowReel(this.stage)
    this.set({ shelf: readShelf() })
    this.toCover()
    return () => {
      for (const timer of this.timers.values()) window.clearTimeout(timer)
      this.timers.clear()
      this.reel?.stop()
      this.sound.close()
      this.stage?.dispose()
      this.stage = null
    }
  }

  // --- which one ----------------------------------------------------------------

  /** The one on the table, from wherever it was left. */
  enter = (): void => {
    const { shelf } = this.view
    this.sound.wake()
    this.sound.music(true)
    this.sound.click()
    this.reel?.stop()
    this.cancelAll()
    this.room = this.ready?.no === shelf.no ? this.ready : roomAt(shelf.no)
    this.past = [this.room.start]
    for (const dir of shelf.way) {
      const after = tilt(this.room, this.now, dir)
      // From an older version, in which this number was another room: from the start, then.
      if (!after || after.wet.length > 0 || together(this.room, after.crowd)) {
        this.past = [this.room.start]
        break
      }
      this.past.push(after.crowd)
    }
    if (this.past.length !== shelf.way.length + 1) this.keep({ way: [], asked: false })
    this.stage?.set(this.room, this.now, false)
    this.set({ screen: 'play', room: this.room, solved: false, card: false, panel: null, advice: null, news: null, asked: this.view.shelf.asked })
    this.count()
  }
  /** Not every room is for everybody. */
  leaveThem = (): void => {
    const { no, far } = this.view.shelf
    this.keep({ no: no + 1, far: Math.max(far, no + 1), way: [], asked: false })
    this.enter()
  }
  /** On the cover: any number that has been reached. */
  choose = (by: 1 | -1): void => {
    const { no, far } = this.view.shelf
    const to = Math.min(far, Math.max(1, no + by))
    if (to === no) return this.sound.no()
    this.sound.click()
    this.keep({ no: to, way: [], asked: false })
  }

  toCover = (): void => {
    this.cancelAll()
    this.sound.music(false)
    this.reel?.start()
    this.set({ screen: 'cover', solved: false, card: false, panel: null, advice: null, news: null })
  }

  // --- playing it ---------------------------------------------------------------

  go = (dir: Dir): void => {
    const { screen, panel, solved } = this.view
    if (screen !== 'play' || panel || solved) return
    if (this.sliding) {
      this.waiting = dir
      return
    }
    const after = tilt(this.room, this.now, dir)
    if (!after) {
      this.stage?.nudge(dir)
      return this.sound.no()
    }
    this.sliding = true
    const long = this.stage?.slide(after, dir) ?? 0
    this.sound.roll(long)
    if (after.wet.length > 0) {
      this.falling = true
      this.set({ advice: null, news: null })
      this.after('slide', long * 1000, () => this.splash())
      return
    }
    const done = together(this.room, after.crowd)
    this.past.push(after.crowd)
    this.keep(done ? this.scored() : { way: [...this.view.shelf.way, dir] })
    this.set({ advice: null, news: null, solved: done, turns: this.past.length - 1 })
    this.after('slide', long * 1000, () => this.land(after, done))
  }

  private land({ crowd, far }: Tilted, solved: boolean): void {
    this.sliding = false
    const before = this.view.held
    this.sound.stop(Math.max(...far))
    this.stage?.settle(crowd)
    const held = this.count()
    if (held > before) {
      const of = huddles(this.room, crowd)
      const old = huddles(this.room, this.past[this.past.length - 2])
      // Whoever has just found somebody says so, or one of them does.
      const who = crowd.findIndex((_, one) => of.filter((each) => each === of[one]).length > 1 && old.filter((each) => each === old[one]).length === 1)
      this.stage?.meet(Math.max(0, who), hello(this.hellos++))
      this.sound.meet(held)
    } else if (solved) this.sound.meet(held)
    if (solved) {
      this.waiting = null
      this.after('cheer', 260, () => {
        this.stage?.cheer()
        this.sound.solved()
      })
      this.after('card', LINGER, () => {
        this.set({ card: true })
        this.after('ready', 300, () => (this.ready = roomAt(this.view.shelf.no)))
      })
      return
    }
    this.goOn()
  }

  /** They are fished out again, and it never happened. */
  private splash(): void {
    this.sound.splash()
    this.waiting = null
    this.set({ news: fell(this.splashes++) })
    this.after('slide', UNDER, () => {
      // Whatever was pushed in the meantime was meant for a room without a splash in it.
      this.halt()
      this.stage?.set(this.room, this.now, false)
      this.stage?.settle(this.now)
    })
  }

  private goOn(): void {
    const { waiting } = this
    this.waiting = null
    if (waiting !== null) this.go(waiting)
  }

  /** One tilt back, as often as there are tilts. */
  undo = (): void => {
    // Taking back a splash is only getting them out sooner.
    if (this.falling) {
      this.halt()
      return this.back()
    }
    if (this.view.solved || this.past.length < 2) return this.sound.no()
    this.halt()
    this.past.pop()
    this.sound.back()
    this.keep({ way: this.view.shelf.way.slice(0, -1) })
    this.back()
  }
  restart = (): void => {
    if (this.view.solved || this.past.length < 2) return this.sound.no()
    this.halt()
    this.past = [this.room.start]
    this.sound.back()
    this.keep({ way: [] })
    this.back()
  }
  private back(): void {
    this.stage?.point(null)
    this.stage?.settle(this.now)
    this.set({ advice: null, news: null, panel: null })
    this.count()
  }

  /** Asks somebody who has seen all of it. They say the next tilt, or how far back it went wrong. */
  ask = (): void => {
    if (this.view.solved || this.sliding) return
    this.sound.pity()
    this.keep({ asked: true })
    this.set({ asked: true })
    const answer = solve(this.room, this.now)
    if (answer) {
      this.stage?.point(answer.way[0])
      return this.set({ advice: { lean: answer.way[0] }, news: null })
    }
    let back = 1
    while (!solve(this.room, this.past[this.past.length - 1 - back])) back += 1
    this.set({ advice: { back }, news: null })
  }

  // --- everything else ------------------------------------------------------------

  turnTo = (panel: View['panel']): void => {
    this.sound.click()
    this.set({ panel })
  }
  mute = (): void => {
    this.sound.loud(this.view.muted)
    this.set({ muted: !this.view.muted })
    this.sound.click()
  }
  give = (margins: Margins): void => this.stage?.eye.give(margins)

  private get now(): readonly number[] {
    return this.past[this.past.length - 1]
  }
  /** On to the next one, now and not when the card is pressed. Only the first time counts: going back to an old one is for fun. */
  private scored(): Partial<Shelf> {
    const { no, far, asked, alone, helped } = this.view.shelf
    const next = { no: no + 1, way: [], asked: false }
    if (no < far) return next
    return { ...next, far: no + 1, alone: alone + Number(!asked), helped: helped + Number(asked) }
  }
  private count(): number {
    const of = huddles(this.room, this.now)
    const held = of.filter((one) => of.filter((other) => other === one).length > 1).length
    this.set({ held, turns: this.past.length - 1 })
    this.sound.company(held / of.length)
    return held
  }
  private keep(some: Partial<Shelf>): void {
    const shelf = { ...this.view.shelf, ...some }
    keepShelf(shelf)
    this.set({ shelf })
  }

  private halt(): void {
    this.cancel('slide')
    this.sliding = this.falling = false
    this.waiting = null
  }
  private cancelAll(): void {
    this.halt()
    for (const what of ['cheer', 'card', 'ready']) this.cancel(what)
  }
  private after(what: string, long: number, then: () => void): void {
    this.cancel(what)
    this.timers.set(what, window.setTimeout(then, long))
  }
  private cancel(what: string): void {
    window.clearTimeout(this.timers.get(what))
  }
  private set(some: Partial<View>): void {
    this.view = { ...this.view, ...some }
    for (const listener of this.listeners) listener()
  }
}
