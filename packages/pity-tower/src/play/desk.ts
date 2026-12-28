import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { advance, closeSession, command, here, mySide, openSession, setPace, start, type Session } from '../net'
import { begin, buildRefusal, CALM, far, HIGH, landOf, mayStand, step, WIDE, type Command, type Cue, type Game, type GuestKind, type Level, type Side, type TowerKind } from '../sim'
import { NOTHING, Theatre } from '../scene'
import { ALONE, dial } from './line'
import { createSound } from './sound'
import { sayFor, type Said } from './talk'
import { readView, type View } from './view'

/**
 * Where the night, the picture, the noise and the screens meet.
 *
 * It holds the session and what this one person has in their hands, and hands
 * React a snapshot whenever something in it has changed. It decides nothing
 * about the game: every press ends up in a command that might be refused.
 */
export type Settings = { seed: number; level: Level; side: Side }
export type Desktop = {
  screen: 'cover' | 'night'
  settings: Settings
  view: View | null
  tool: TowerKind | null
  gate: 0 | 1
  aiming: boolean
  window: 'menu' | 'help' | null
  said: (Said & { key: number }) | null
  /** Why something was refused, for a moment. */
  no: { text: string; key: number } | null
  loud: boolean
  touch: boolean
  /** In a room: still finding out who is here, or the line is dead. */
  line: 'none' | 'opening' | 'open' | 'lost'
  company: string[]
  starting: boolean
}

const SAID_FOR = 2.6
const NO_FOR = 1.8

export class Desk {
  theatre: Theatre | null = null
  readonly sound = createSound()
  private session: Session
  private demo: Game
  private listeners = new Set<() => void>()
  private state: Desktop
  private night = 0
  private tile: { x: number; y: number; fits: boolean } | null = null
  private chosen: number | null = null
  private clock = 0
  private lookAt = 0
  private saidUntil = 0
  private noUntil = 0
  private count = 0
  private pity = 0
  private demoOwed = 0
  private askAt = 0
  private shut = false

  constructor(
    private host: XpHost | null,
    private topic: string,
    settings: Settings,
    private auto: boolean,
  ) {
    this.session = openSession(ALONE)
    this.demo = rehearse(settings.seed)
    this.state = {
      screen: 'cover', settings, view: null, tool: null, gate: 0, aiming: false, window: null, said: null, no: null, loud: true, touch: false,
      line: host ? 'opening' : 'none', company: [], starting: false,
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  read = (): Desktop => this.state
  private set(change: Partial<Desktop>): void {
    const keys = Object.keys(change) as (keyof Desktop)[]
    // Views are made afresh ten times a second and are mostly the same one again.
    if (keys.every((key) => this.state[key] === change[key] || JSON.stringify(this.state[key]) === JSON.stringify(change[key]))) return
    this.state = { ...this.state, ...change }
    for (const listener of this.listeners) listener()
  }

  open(element: HTMLElement): () => void {
    this.shut = false
    const theatre = new Theatre(element)
    this.theatre = theatre
    theatre.onFrame = this.frame
    if (this.host && this.state.line !== 'open') {
      void dial(this.host, this.topic).then(({ session, lost }) => {
        if (this.shut) return closeSession(session)
        this.session = session
        this.set({ line: lost ? 'lost' : 'open' })
      })
    }
    if (this.auto) this.start()
    return () => {
      this.shut = true
      theatre.dispose()
      this.theatre = null
      this.sound.close()
      if (this.host) {
        closeSession(this.session)
        this.session = openSession(ALONE)
        this.night = 0
        this.set({ line: 'opening', screen: 'cover', view: null })
      }
    }
  }
  /** The page is going away: say so, rather than have the other one wait for us. */
  leave(): void {
    if (this.host) closeSession(this.session)
  }

  private frame = (dt: number): void => {
    const { session, theatre } = this
    if (!theatre) return
    this.clock += dt
    const cues = advance(session, Math.min(dt, session.socket ? dt : 0.25))
    if (session.game && session.night !== this.night) this.enter()
    const { screen } = this.state
    if (screen === 'cover') this.rehearse(dt)
    if (this.state.starting && this.clock > this.askAt && session.settled) {
      // Asked again if nothing came of it: a message can get lost on the way.
      this.askAt = this.clock + 1.5
      start(session, this.state.settings)
      if (session.night !== this.night) this.enter()
    }
    theatre.game = screen === 'night' && session.game ? session.game : this.demo
    if (screen === 'night') for (const cue of cues) this.hear(cue)
    if (this.state.said && this.clock > this.saidUntil) this.set({ said: null })
    if (this.state.no && this.clock > this.noUntil) this.set({ no: null })
    if (this.clock < this.lookAt) return this.show()
    this.lookAt = this.clock + 0.1
    if (this.chosen !== null && !session.game?.towers.some((one) => one.id === this.chosen)) this.chosen = null
    this.set({ view: screen === 'night' ? readView(session, this.chosen) : null, company: here(session).map(([, one]) => one.name) })
    this.sound.mood(session.game?.guests.length ?? 0, this.state.view?.dawn ?? 0)
    this.show()
  }

  private show(): void {
    const { theatre, state } = this
    if (!theatre) return
    const side = mySide(this.session)
    theatre.show = state.screen === 'cover' ? NOTHING : { cruise: false, tool: state.tool, tile: this.tile, chosen: this.chosen, gate: side === 1 ? state.gate : -1, aiming: state.aiming }
  }

  /** A night has begun, here or on the other machine. */
  private enter(): void {
    this.night = this.session.night
    this.tile = null
    this.chosen = null
    this.sound.music(true)
    this.set({ screen: 'night', starting: false, tool: null, aiming: false, window: null, said: null, no: null, gate: 0, view: readView(this.session, null) })
  }

  private rehearse(dt: number): void {
    this.demoOwed = Math.min(3, this.demoOwed + dt * 10)
    for (; this.demoOwed >= 1; this.demoOwed -= 1) {
      if (this.demo.winner !== null) this.demo = rehearse(this.state.settings.seed)
      for (const cue of step(this.demo)) this.theatre?.cue(cue)
    }
  }

  private hear(cue: Cue): void {
    const me = mySide(this.session)
    this.theatre?.cue(cue)
    this.sound.cue(cue, me)
    // Lights go out in handfuls, and one bunch of flowers is enough for all of them.
    if (cue.type === 'pity' && this.state.said?.kind === 'pity') return
    const said = sayFor(cue, me, this.pity)
    if (!said) return
    if (cue.type === 'pity') this.pity += 1
    this.count += 1
    this.saidUntil = this.clock + SAID_FOR
    this.set({ said: { ...said, key: this.count } })
  }

  private refuse(text: string): void {
    this.count += 1
    this.noUntil = this.clock + NO_FOR
    this.sound.no()
    this.set({ no: { text, key: this.count } })
  }
  private try(what: Command): boolean {
    const no = command(this.session, what)
    if (no) this.refuse(no)
    return !no
  }

  // ---- the cover ----------------------------------------------------------

  settle(change: Partial<Settings>): void {
    const settings = { ...this.state.settings, ...change }
    if (settings.seed !== this.state.settings.seed) this.demo = rehearse(settings.seed)
    this.set({ settings })
  }
  start(change: Partial<Settings> = {}): void {
    this.settle(change)
    this.askAt = 0
    this.set({ starting: true })
  }
  toCover(): void {
    this.sound.music(false)
    this.set({ screen: 'cover', window: null, tool: null, aiming: false, view: null })
    if (this.session.game && this.session.game.winner === null && !this.session.socket) {
      this.session.game = null
    }
  }
  /** Out of the night. Alone you just leave; with somebody opposite you hand it to them. */
  giveUp(): void {
    if (this.session.socket && here(this.session).length > 0 && mySide(this.session) !== null) {
      this.set({ window: null })
      this.try({ do: 'quit' })
    } else this.toCover()
  }

  // ---- the night ----------------------------------------------------------

  get side(): Side | null {
    return this.state.screen === 'night' && this.session.game?.winner === null ? mySide(this.session) : null
  }
  get holding(): boolean {
    return this.state.tool !== null || this.state.aiming
  }

  take(tool: TowerKind | null): void {
    this.tile = null
    if (tool) this.chosen = null
    this.sound.click()
    this.set({ tool, aiming: false })
  }
  choose(id: number | null): void {
    this.chosen = id
    if (id !== null) this.sound.click()
    this.set({ tool: null, view: readView(this.session, id) })
  }
  upgrade(): void {
    if (this.chosen !== null) this.try({ do: 'upgrade', id: this.chosen })
  }
  sell(): void {
    if (this.chosen !== null && this.try({ do: 'sell', id: this.chosen })) this.choose(null)
  }
  send(kind: GuestKind): boolean {
    return this.side === 1 && this.try({ do: 'send', kind, gate: this.state.gate })
  }
  toGate(gate: 0 | 1): void {
    if (gate !== this.state.gate) this.sound.click()
    this.set({ gate })
  }
  trick(): void {
    const { view, aiming } = this.state
    if (this.side === 0) this.try({ do: 'rewind' })
    else if (this.side === 1) {
      if (aiming) this.set({ aiming: false })
      else if (view && view.trick > 0) this.refuse(t('Ready in {n}', { n: view.trick }))
      else this.set({ aiming: true })
      this.tile = null
    }
  }

  openWindow(window: Desktop['window']): void {
    // Alone, looking something up stops the clock. With somebody opposite it cannot.
    if (!this.session.socket || here(this.session).length === 0) setPace(this.session, { paused: window !== null })
    this.set({ window })
  }
  pause(): void {
    setPace(this.session, { paused: !this.session.paused })
  }
  speed(): void {
    setPace(this.session, { speed: this.session.speed === 2 ? 1 : 2 })
  }
  mute(): void {
    this.sound.loud(!this.state.loud)
    this.set({ loud: !this.state.loud })
  }
  touch(on: boolean): void {
    this.set({ touch: on })
  }

  /** What is under the finger while something is in hand. A finger is wider than a tile, so near enough counts. */
  hover(x: number, y: number): void {
    const cell = this.theatre?.cell(x, y)
    const { game } = this.session
    const { tool, aiming } = this.state
    if (!cell || !game || (!tool && !aiming)) {
      this.tile = null
      return
    }
    const [cx, cy] = [Math.max(0, Math.min(WIDE - 1, Math.round(cell[0]))), Math.max(0, Math.min(HIGH - 1, Math.round(cell[1])))]
    this.tile = { x: cx, y: cy, fits: true }
    if (!tool) return
    const land = landOf(game.seed)
    const stands = (tx: number, ty: number) => mayStand(land, tx, ty) && !game.towers.some((one) => one.x === tx && one.y === ty)
    if (!stands(cx, cy)) {
      let [best, near] = [null as [number, number] | null, 0.95]
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const away = far(cell[0], cell[1], cx + dx, cy + dy)
          if (away < near && stands(cx + dx, cy + dy)) [best, near] = [[cx + dx, cy + dy], away]
        }
      }
      if (best) this.tile = { x: best[0], y: best[1], fits: true }
    }
    this.tile.fits = buildRefusal(game, tool, this.tile.x, this.tile.y) === null
  }
  unhover(): void {
    this.tile = null
  }
  /** Lets go of what is in hand, here. A tower that stands is a tool put away. */
  drop(x: number, y: number): void {
    this.hover(x, y)
    const { tile } = this
    const { tool, aiming } = this.state
    this.tile = null
    if (!tile) return
    if (tool && this.try({ do: 'build', kind: tool, x: tile.x, y: tile.y })) this.set({ tool: null })
    if (aiming && this.try({ do: 'glitch', x: tile.x, y: tile.y })) this.set({ aiming: false })
  }

  /** A press on the picture, with nothing in hand. */
  tap(x: number, y: number, touch: boolean): void {
    const { theatre, side } = this
    const { game } = this.session
    if (!theatre || !game || side === null) return
    const cell = theatre.cell(x, y)
    if (side === 1) {
      // Pointing at a gate, or anywhere on the road that only it leads to.
      if (!cell) return
      const land = landOf(game.seed)
      const near = ([0, 1] as const).map((gate) => Math.min(...land.roads[gate].cells.slice(0, land.shared[gate]).map(([rx, ry]) => far(rx, ry, cell[0], cell[1]))))
      if (Math.min(...near) < 1.2) this.toGate(near[0] <= near[1] ? 0 : 1)
      return
    }
    this.choose(theatre.towerAt(x, y, Math.max(touch ? 26 : 14, theatre.grain * 0.62)))
  }
}

/** The cover's night: the computer against itself, from the moment it gets interesting. */
function rehearse(seed: number): Game {
  const game = begin({ seed, level: 'fair', builder: null, sender: null })
  while (game.tick < (CALM + 75) * 10 && game.winner === null) step(game)
  return game
}
