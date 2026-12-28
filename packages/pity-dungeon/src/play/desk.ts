import { act, begin, beastAt, DIRS, distances, floorOf, freshSeed, indexOf, isFree, join, MOST_GHOSTS, plus, ROOMS_A_FLOOR, same, steps, wallAt, type Command, type Happening, type Run, type Spot, type Thing } from '../rules'
import { Stage, type Room } from '../scene'
import { EMPTY, keepRun, keepShelf, readRun, readShelf, type Shelf } from './shelf'
import { createSound } from './sound'
import { first, type View } from './view'

/**
 * The game as the screens see it, held together outside React.
 *
 * A command is carried out and saved at once; what is played back afterwards
 * is only the picture of it, in three short beats: you, your ghosts, them.
 * Nobody ever waits for that. Another press jumps to the end of it.
 */
const BEAT = 125
/** How long the end of something is looked at before a card goes over it. */
const LINGER = { offer: 620, dead: 1500, out: 1900 } as const
const TITLE = 1900

export class Desk {
  readonly sound = createSound()
  private stage: Stage | null = null
  private view: View
  private readonly still: View
  /** Where the rules have got to; the view may be up to three beats behind. */
  private truth: Run
  private listeners = new Set<() => void>()
  private timers = new Map<string, number>()

  constructor(seed: number) {
    this.truth = begin(seed)
    this.view = this.still = first(this.truth)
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
    this.set({ shelf: readShelf(), saved: readRun() })
    this.toCover()
    return () => {
      for (const timer of this.timers.values()) window.clearTimeout(timer)
      this.timers.clear()
      this.sound.close()
      this.stage?.dispose()
      this.stage = null
    }
  }

  // --- a run ------------------------------------------------------------------

  start = (): void => {
    const { shelf } = this.view
    this.enter(begin(freshSeed(), shelf.souls, shelf.no))
  }
  resume = (): void => {
    if (this.view.saved) this.enter(this.view.saved)
  }

  private enter(run: Run): void {
    this.sound.wake()
    this.sound.music(true)
    this.sound.click()
    this.truth = run
    keepRun(run)
    this.cancel('beat')
    this.set({ screen: 'play', saved: null, panel: null, card: run.stage.at === 'offer', run, look: null, movedOn: null })
    this.stage?.set(run, false)
    this.announce(run)
    this.mood()
  }

  /** The room behind the cover: this evening's ghosts, standing about in it. */
  toCover = (): void => {
    const { shelf } = this.view
    const over = this.truth.stage.at === 'dead' || this.truth.stage.at === 'out'
    const saved = this.view.screen === 'play' ? (over ? null : this.truth) : this.view.saved
    this.cancel('beat')
    this.cancel('card')
    this.sound.music(false)
    this.stage?.set(pose(shelf, this.still.run), true)
    this.set({ screen: 'cover', panel: null, card: false, look: null, title: null, saved })
  }

  /** Lets every ghost go, and starts counting from one. What you have managed stays managed. */
  forget = (): void => {
    const shelf = { ...this.view.shelf, souls: [], no: 1 }
    keepShelf(shelf)
    keepRun(null)
    this.set({ shelf, saved: null })
    this.stage?.set(pose(shelf, this.still.run), true)
  }

  do = (command: Command): void => {
    if (this.view.screen !== 'play' || (this.view.panel && command.do !== 'give-up')) return
    this.catchUp()
    const { run, out } = act(this.truth, command)
    if (out.length === 0) return this.sound.no()
    const old = this.truth
    this.truth = run
    keepRun(run.stage.at === 'play' || run.stage.at === 'offer' ? run : null)
    if (run.stage.at === 'dead' || run.stage.at === 'out') this.leaveBehind(run)
    if (run.room !== old.room) return this.nextRoom(run, out)
    this.set({ panel: null, look: null, card: false })
    this.act(split(out), run)
  }

  private act(beats: Happening[][], run: Run): void {
    const [now, ...later] = beats
    this.stage?.play(now, run)
    this.sound.beat(now)
    // Hearts change when it hits you, and not when it is all over.
    if (later.length === 0 || now.some((what) => what.type === 'heart' || (what.type === 'hurt' && what.who === 0))) this.set({ run })
    this.after('beat', BEAT, () => (later.length > 0 ? this.act(later, run) : this.land(run)))
  }

  private land(run: Run): void {
    this.stage?.settle(run)
    this.set({ run })
    this.mood()
    const { at } = run.stage
    if (at !== 'play') this.after('card', LINGER[at], () => this.set({ card: true }))
  }

  /**
   * Whatever was still being shown has now been shown. It lands like any other
   * turn, because it may have been the last one: the press that got here is
   * then refused, and the card is the only way on.
   */
  private catchUp(): void {
    if (!this.timers.has('beat')) return
    this.cancel('beat')
    this.land(this.truth)
  }

  private nextRoom(run: Run, out: Happening[]): void {
    this.sound.beat(out)
    this.set({ run, card: false, look: null })
    this.stage?.set(run, false)
    this.announce(run)
    this.mood()
  }

  private announce(run: Run): void {
    if (run.room % ROOMS_A_FLOOR !== 0 || run.here > 0) return this.set({ title: null })
    this.set({ title: run.room })
    this.after('title', TITLE, () => this.set({ title: null }))
  }

  /** Written down the moment it happens, so that closing the page is not a way out of it. */
  private leaveBehind(run: Run): void {
    const { shelf } = this.view
    const best = Math.max(shelf.best, run.room)
    const next: Shelf =
      run.stage.at === 'dead'
        ? { ...shelf, best, souls: join(shelf.souls, run.stage.soul), no: run.no + 1 }
        : { ...EMPTY, best, outs: shelf.outs + 1, fewest: shelf.fewest ? Math.min(shelf.fewest, run.no) : run.no }
    keepShelf(next)
    this.set({ shelf: next, movedOn: run.stage.at === 'dead' && shelf.souls.length >= MOST_GHOSTS ? shelf.souls[0].no : null })
  }

  // --- what fingers do ----------------------------------------------------------

  go = (dir: number): void => this.do({ do: 'go', dir })
  wait = (): void => this.do({ do: 'wait' })
  take = (thing: Thing): void => this.do({ do: 'take', thing })
  giveUp = (): void => this.do({ do: 'give-up' })

  /** A tile was pressed: next door is a step, yourself is a wait, somebody is a look, anywhere else is one step that way. */
  tap(x: number, y: number): void {
    const { truth } = this
    const spot = this.stage?.pick(x, y)
    if (!spot || truth.stage.at !== 'play' || this.view.screen !== 'play') return
    if (same(spot, truth.you)) return this.wait()
    const next = DIRS.findIndex((dir) => same(plus(truth.you, dir), spot))
    if (next >= 0) return this.go(next)
    if (beastAt(truth, spot)) return this.lookAt(spot)
    const far = distances(spot, (one) => wallAt(truth, one) || beastAt(truth, one) !== undefined)
    const ways = DIRS.map((dir, index) => ({ index, to: plus(truth.you, dir) })).filter(({ to }) => isFree(truth, to))
    const best = ways.sort((a, b) => far[indexOf(a.to)] - far[indexOf(b.to)])[0]
    if (best && far[indexOf(best.to)] < Infinity) this.go(best.index)
    else this.sound.no()
  }

  hover(x: number, y: number): void {
    const spot = this.view.screen === 'play' && this.truth.stage.at === 'play' ? (this.stage?.pick(x, y) ?? null) : null
    this.stage?.point(spot)
    this.lookAt(spot)
  }
  unhover(): void {
    this.stage?.point(null)
  }

  private lookAt(at: Spot | null): void {
    const beast = at && beastAt(this.truth, at)
    const was = this.view.look
    if (!beast) return was ? this.set({ look: null }) : undefined
    if (was?.kind !== beast.kind || steps(was.at, beast) > 0) this.set({ look: { kind: beast.kind, at: { x: beast.x, y: beast.y } } })
  }

  // --- the rest of the screen ---------------------------------------------------

  turnTo = (panel: View['panel']): void => {
    this.sound.click()
    this.set({ panel })
  }
  mute = (): void => {
    this.sound.wake()
    this.sound.loud(this.view.muted)
    this.set({ muted: !this.view.muted })
  }
  /** What the screens have left for the room to be seen in. */
  give(room: Room): void {
    this.stage?.eye.give(room)
  }

  private mood(): void {
    const { you, room } = this.truth
    this.sound.mood(floorOf(room), 1 - (you.hp - 1) / Math.max(1, you.max - 1))
  }

  private set(change: Partial<View>): void {
    this.view = { ...this.view, ...change }
    for (const listener of this.listeners) listener()
  }
  private after(name: string, ms: number, then: () => void): void {
    this.cancel(name)
    this.timers.set(
      name,
      window.setTimeout(() => {
        this.timers.delete(name)
        then()
      }, ms),
    )
  }
  private cancel(name: string): void {
    window.clearTimeout(this.timers.get(name))
    this.timers.delete(name)
  }
}

/** A turn, cut where one side hands over to the next. Sides that did nothing do not cost a beat. */
function split(out: Happening[]): Happening[][] {
  const beats: Happening[][] = [[]]
  for (const what of out) {
    if (what.type === 'go') beats.push([])
    beats[beats.length - 1].push(what)
  }
  return beats
}

/** Where everybody stands for the picture on the cover. */
function pose(shelf: Shelf, room: Run): Run {
  const spots: Spot[] = [{ x: 2, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 2 }, { x: 5, y: 4 }, { x: 4, y: 3 }, { x: 2, y: 2 }, { x: 5, y: 2 }, { x: 1, y: 3 }, { x: 6, y: 3 }]
  return {
    ...room,
    walls: [{ x: 0, y: 1 }, { x: 6, y: 1 }],
    you: { ...room.you, x: 3, y: 5 },
    beasts: [],
    ghosts: shelf.souls.map((soul, index) => ({ ...soul, ...spots[index], rest: 0 })),
  }
}
