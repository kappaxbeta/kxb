import type { XpHost, XpSaveInfo, XpSaves, XpSocket } from '@kxb/xp/host'
import { SaveStale } from '@kxb/xp/host'
import { t } from '../german'
import { advance, askForSave, closeSession, command, company, mine, openSession, setPace, type Person, type Session } from '../net'
import { begin, BUILDINGS, freshSeed, HZ, planetsOf, readGame, refusal, SIDE, step, type BuildingKind, type Command, type Game, type Stance } from '../sim'
import { Theatre, type Hit, type Show } from '../scene'
import { hintsFor } from './hints'
import { titled } from './shelf'
import { createSound, type Sound } from './sound'
import { hear, hello, type Line, type News } from './talk'
import { aimed } from './aim'
import { keepsTool, setKeepsTool } from './habits'
import { freshUi, isLaid, type Settings, type Tool, type Ui } from './ui'
import { viewOf, type View } from './view'

/**
 * The desk the player sits at: the war being played, what is on the screen, and
 * what is in their hand. Everything the buttons and the fingers do goes through
 * here, and the screens get a finished `View` back through `subscribe`.
 *
 * A class and not a pile of hooks, because a war goes on between two renders.
 */
const TICK = 50
const LOOK = 200
/** A war nobody has played for two minutes is not worth a place on the shelf. */
const WORTH_KEEPING = 120 * HZ
const AUTOSAVE = 60_000

export type Toast = News & { id: number }
export type Desktop = { view: View; toasts: Toast[]; line: (Line & { id: number }) | null; save: XpSaveInfo | null; saving: boolean; person: Person | null; code: string | null; loud: boolean; keepTool: boolean }

/**
 * A line that never opens says nothing either way, and "JOINING…" for ever is
 * the worst of the three answers. One that opens after all is hung up again.
 */
const PATIENCE = 20_000
/** How long a street or a clearing waits for its next stroke, and how long another of the same is offered. */
const PAUSE = 3500
const OFFER = 8000
function inTime(joining: Promise<XpSocket>): Promise<XpSocket> {
  return new Promise((resolve, reject) => {
    let late = false
    const timer = window.setTimeout(() => {
      late = true
      reject(new Error(t('The other player cannot be reached just now. Your war is saved; try it again from LOAD.')))
    }, PATIENCE)
    joining.then(
      (socket) => {
        if (late) return socket.leave()
        window.clearTimeout(timer)
        resolve(socket)
      },
      (error: unknown) => {
        window.clearTimeout(timer)
        reject(error instanceof Error ? error : new Error(t('The other player cannot be reached just now.')))
      },
    )
  })
}

export class Desk {
  theatre: Theatre | null = null
  private session: Session
  private ui: Ui
  private now: Desktop
  private listeners = new Set<() => void>()
  private resting = 0
  private working = false
  private timer = 0
  private last = 0
  private looked = 0
  private savedAt = 0
  private ids = 1
  private sound: Sound = createSound()
  private marked: { key: string; hints: Show['hints'] } = { key: '', hints: new Map() }
  readonly saves: XpSaves | undefined

  constructor(private host: XpHost | undefined, seed: number) {
    this.saves = host?.saves
    const settings: Settings = { mode: 'solo', level: 'fair', lords: 1, seed }
    this.ui = freshUi(settings)
    this.session = this.demo(settings)
    this.now = { view: viewOf(this.session, this.ui), toasts: [], line: null, save: null, saving: false, person: null, code: null, loud: true, keepTool: false }
  }

  // ------------------------------------------------------------ being watched
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }
  read = (): Desktop => this.now

  private tell(change: Partial<Desktop> = {}): void {
    this.looked = performance.now()
    this.now = { ...this.now, ...change, view: viewOf(this.session, this.ui) }
    this.aim()
    for (const listener of this.listeners) listener()
  }

  set(change: Partial<Ui>): void {
    this.ui = { ...this.ui, ...change }
    this.tell()
  }

  // ------------------------------------------------------------ on and off
  open(element: HTMLElement): () => void {
    this.theatre = new Theatre(element)
    this.last = performance.now()
    this.timer = window.setInterval(this.tick, TICK)
    this.tell({ keepTool: keepsTool() })
    void this.host?.identity?.current().then((person) => this.tell({ person: person ? { id: person.id, name: person.name } : null })).catch(() => {})
    const leaving = () => {
      if (document.hidden && this.ui.screen === 'war') void this.keep(true)
    }
    document.addEventListener('visibilitychange', leaving)
    return () => {
      document.removeEventListener('visibilitychange', leaving)
      window.clearInterval(this.timer)
      window.clearTimeout(this.resting)
      this.theatre?.dispose()
      this.theatre = null
      this.sound.close()
      this.sound = createSound()
    }
  }

  /** For good: the page is going away. */
  close(): void {
    closeSession(this.session)
  }

  private tick = (): void => {
    const at = performance.now()
    const dt = (at - this.last) / 1000
    this.last = at
    if (this.ui.screen === 'cover') this.showOff()
    else if (!(document.hidden && !this.session.socket)) {
      const cues = advance(this.session, Math.min(dt, 30))
      const me = mine(this.session)
      for (const cue of cues) {
        this.theatre?.cue(cue)
        this.sound.cue(cue, me, this.ui.planet, this.ui.tab)
        const { news, line } = hear(cue, this.session.game, me)
        if (news) this.toast(news)
        if (line) this.say(line)
      }
      if (this.session.wantsSave) {
        this.session.wantsSave = false
        void this.keep(false)
      }
      if (at - this.savedAt > AUTOSAVE && this.session.keeping && !this.session.paused) void this.keep(true)
      this.sound.mood(this.now.view.here.enemies > 0 || this.now.view.here.enemyShips > 0)
    }
    if (at - this.looked > LOOK) this.tell()
  }

  // ------------------------------------------------------------ the cover
  /** The city behind the cover: a real war with the computer in every chair, on fast forward until there is something to see. */
  private demo(settings: Settings): Session {
    const game = begin({ seed: settings.seed, mode: 'solo', level: 'fair', lords: 1 })
    game.empires[0].away = true
    return openSession({ game, me: { id: 'nobody', name: 'Nobody' } })
  }
  private showOff(): void {
    const { game } = this.session
    if (game.tick < 9 * 60 * HZ) {
      // As much war as fits in a slice of the tick, so a slow phone gets a slower one and not a stuck cover.
      const until = performance.now() + 14
      while (performance.now() < until && game.winner === null) step(game)
    } else if (game.winner === null) for (const cue of step(game)) this.theatre?.cue(cue)
  }
  settle(change: Partial<Settings>): void {
    const settings = { ...this.ui.settings, ...change }
    if (change.seed !== undefined) this.session = this.demo(settings)
    this.sound.click()
    this.set({ settings })
  }
  preview(): Game {
    const { seed, mode, level, lords } = this.ui.settings
    return begin({ seed, mode, level, lords })
  }

  // ------------------------------------------------------------ starting, loading, sharing
  /** Runs something that can fail in words, and shows the words. */
  async attempt<T>(busy: string, what: () => Promise<T>): Promise<T | null> {
    if (this.ui.busy) return null
    this.set({ busy })
    try {
      return await what()
    } catch (error) {
      this.toast({ text: error instanceof Error ? t.any(error.message) : t('That did not work.'), tone: 'bad' })
      return null
    } finally {
      this.set({ busy: null })
    }
  }

  start(): Promise<unknown> {
    this.sound.wake()
    const { settings } = this.ui
    const name = this.now.person?.name
    return this.attempt(t('STARTING…'), async () => {
      const game = begin({ ...settings, names: name ? [name] : [] })
      if (settings.mode === 'solo') {
        this.sit(game, null, 0)
        this.say(hello(settings.level))
        return
      }
      if (!this.saves?.share || !this.now.person) throw new Error(t('Two players share a save, so both of you need to be signed in.'))
      const save = await this.saves.save({ name: this.title(game), note: this.note(game), data: game })
      const code = await this.saves.share(save.id)
      await this.join(game, save)
      this.tell({ code })
      this.set({ panel: 'saves' })
      this.say({ who: 'steward', name: 'Steward Rewind', text: t('Give your friend this code: {code}. Until they are here the computer keeps their chair warm.', { code }) })
    })
  }

  load(id: string): Promise<unknown> {
    this.sound.wake()
    return this.attempt(t('LOADING…'), async () => {
      const { info, data } = await this.saves!.load(id)
      const game = readGame(data)
      if (!game) throw new Error(t('That save cannot be read. It may be from a newer version of the game.'))
      if (game.mode === 'solo') this.sit(game, info, 0)
      else await this.join(game, info)
    })
  }

  enter(code: string): Promise<unknown> {
    return this.attempt(t('JOINING…'), async () => {
      if (!this.saves?.join) throw new Error(t('Sign in to open somebody else’s save.'))
      const info = await this.saves.join(code)
      const { data } = await this.saves.load(info.id)
      const game = readGame(data)
      if (!game) throw new Error(t('That save cannot be read. It may be from a newer version of the game.'))
      await this.join(game, info)
    })
  }

  /** From a file: a war of one's own, with the computer in any other chair. */
  upload(name: string, game: Game): void {
    this.sound.wake()
    this.sit(game, null, 0)
    this.toast({ text: t('{name} is loaded. Save it to keep it here.', { name: titled(name) }), tone: 'good' })
  }

  /** Sits down at a shared save, with a wire to whoever else has it open. */
  private async join(game: Game, info: XpSaveInfo): Promise<void> {
    const joining = this.host?.network?.join(`save-${info.id}`)
    const socket = joining && (await inTime(joining))
    if (!socket) throw new Error(t('There is no way to reach the other player from here.'))
    this.sit(game, info, info.seat, socket)
  }

  private sit(game: Game, save: XpSaveInfo | null, seat: number, socket: Session['socket'] = null): void {
    closeSession(this.session)
    this.session = openSession({ game, me: this.now.person ?? { id: 'me', name: 'You' }, seat, socket, version: save?.version ?? 0 })
    const me = mine(this.session)
    const home = planetsOf(game, me)[0]?.id ?? 0
    this.savedAt = performance.now()
    this.ui = { ...freshUi(this.ui.settings), busy: this.ui.busy, screen: 'war', planet: home }
    this.sound.music(true)
    this.tell({ save, code: null, toasts: [], line: null })
  }

  async leave(): Promise<void> {
    await this.keep(true)
    closeSession(this.session)
    this.session = this.demo(this.ui.settings)
    this.ui = freshUi({ ...this.ui.settings, seed: freshSeed() })
    this.session = this.demo(this.ui.settings)
    this.sound.music(false)
    this.tell({ save: null, code: null, line: null, toasts: [] })
  }

  share(): Promise<unknown> {
    return this.attempt(t('SHARING…'), async () => {
      const { save } = this.now
      if (!save || !this.saves?.share) throw new Error(t('Save it with your account first.'))
      this.tell({ code: await this.saves.share(save.id) })
    })
  }

  // ------------------------------------------------------------ keeping it
  private title(game: Game): string {
    const { mode } = game
    return `${game.planets[0].name} · ${mode === 'solo' ? '1 player' : mode === 'together' ? 'together' : 'against'}`
  }
  private note(game: Game): string {
    const own = planetsOf(game, mine(this.session))
    const minutes = Math.floor(game.tick / HZ / 60)
    return `${minutes} min · ${own.length} ${own.length === 1 ? 'planet' : 'planets'} · ${Math.floor(own.reduce((sum, one) => sum + one.people, 0))} people`
  }

  /** Writes the war down. `quiet` is the clock asking and not a person, and then small things go unsaid. */
  async keep(quiet: boolean, name?: string): Promise<void> {
    const { session, saves } = this
    const { game } = session
    if (!saves || this.now.saving || this.ui.screen !== 'war') return
    if (quiet && ((!this.now.save && game.tick < WORTH_KEEPING) || game.winner !== null)) return
    this.savedAt = performance.now()
    if (!session.keeping && company(session).length > 0) {
      // The other machine has the clock, so it has the right copy.
      askForSave(session)
      if (!quiet) this.toast({ text: t('Asked the other player’s machine to save.'), tone: 'plain' })
      return
    }
    this.tell({ saving: true })
    const old = name === undefined ? this.now.save : null
    const write = { name: name?.trim() || old?.name || this.title(game), note: this.note(game), data: structuredClone(game) }
    try {
      const save = await saves.save(old ? { ...write, id: old.id, version: Math.max(session.version, old.version) } : write)
      if (this.session !== session) return this.tell({ saving: false })
      session.version = save.version
      this.tell({ saving: false, save: { ...save } })
      if (!quiet) this.toast({ text: (await saves.kept()) === 'account' ? t('Saved with your account.') : t('Saved in this browser. Sign in to have it everywhere.'), tone: 'good' })
    } catch (error) {
      this.tell({ saving: false })
      if (error instanceof SaveStale && this.session === session) {
        // Somebody went on with this war on another device. Both are worth keeping.
        this.tell({ save: null })
        this.toast({ text: t('This war went on somewhere else meanwhile. This one is kept as a save of its own.'), tone: 'plain' })
        if (!session.socket) return this.keep(quiet, `${write.name} (2)`.slice(0, 60))
      } else this.toast({ text: error instanceof Error ? t.any(error.message) : t('It was not saved.'), tone: 'bad' })
    }
  }

  /** A save was deleted. If it was this war's, the war goes on without one. */
  forget(id: string): void {
    if (this.now.save?.id === id) this.tell({ save: null, code: null })
  }

  current(): { name: string; game: Game } {
    return { name: this.now.save?.name ?? this.title(this.session.game), game: this.session.game }
  }

  // ------------------------------------------------------------ saying things
  toast(news: News): void {
    const id = this.ids++
    const same = this.now.toasts.filter((one) => one.text !== news.text)
    this.now = { ...this.now, toasts: [...same, { ...news, id }].slice(-4) }
    window.setTimeout(() => {
      this.now = { ...this.now, toasts: this.now.toasts.filter((one) => one.id !== id) }
      for (const listener of this.listeners) listener()
    }, news.tone === 'bad' ? 7000 : 4200)
    for (const listener of this.listeners) listener()
  }
  say(line: Line): void {
    const id = this.ids++
    this.now = { ...this.now, line: { ...line, id } }
    this.sound.talk(line.who)
    window.setTimeout(() => this.hush(id), 9000)
    for (const listener of this.listeners) listener()
  }
  hush = (id?: number): void => {
    if (!this.now.line || (id !== undefined && this.now.line.id !== id)) return
    this.now = { ...this.now, line: null }
    for (const listener of this.listeners) listener()
  }

  // ------------------------------------------------------------ doing things
  order(what: Command, quiet = false): boolean {
    const no = command(this.session, what)
    if (no && !quiet) {
      this.toast({ text: t.any(no), tone: 'bad' })
      this.sound.no()
    } else if (!no) this.sound.yes()
    this.tell()
    return !no
  }
  pace(change: { speed?: number; paused?: boolean }): void {
    setPace(this.session, change)
    this.sound.click()
    this.tell()
  }
  toggleSound(): void {
    const loud = !this.now.loud
    this.sound.loud(loud)
    this.tell({ loud })
  }
  toggleKeepTool(): void {
    const keepTool = !this.now.keepTool
    setKeepsTool(keepTool)
    this.sound.click()
    this.tell({ keepTool })
  }
  click(): void {
    this.sound.click()
  }

  visit(planet: number, tab: Ui['tab'] = 'surface'): void {
    this.sound.click()
    this.set({ planet, tab, building: null, chosen: new Set(), tool: null, again: null, spot: null, stroke: [], rock: null, box: null, boxing: false, target: null, ...(this.ui.panel === 'build' && tab !== 'surface' ? { panel: null } : {}) })
  }

  take(tool: Tool | null): void {
    this.sound.click()
    window.clearTimeout(this.resting)
    this.working = false
    this.set({ tool, again: null, spot: null, stroke: [], building: null, chosen: new Set(), boxing: false, ...(tool ? { tab: 'surface' as const } : {}) })
  }
  /**
   * Puts the tool away because its job is done, and leaves the offer of another.
   *
   * A building is one tap and then finished. A street or a clearing is often
   * several strokes, so those wait a moment after the last one, and start
   * waiting afresh whenever the hand moves. On a phone the list stays shut:
   * it would come back over the very thing that was just built.
   *
   * Whoever would rather say DONE themselves has a switch for it in the menu.
   */
  private rest(after = 0): void {
    window.clearTimeout(this.resting)
    const { tool } = this.ui
    const away = () => {
      if (this.now.keepTool || !tool || this.ui.tool !== tool || this.ui.stroke.length > 0) return
      this.set({ tool: null, again: tool, spot: null, ...(this.theatre?.narrow && this.ui.panel === 'build' ? { panel: null } : {}) })
      this.resting = window.setTimeout(() => this.ui.again === tool && this.set({ again: null }), OFFER)
    }
    if (after === 0) away()
    else this.resting = window.setTimeout(away, after)
  }

  choose(ids: Iterable<number>, add = false): void {
    const chosen = new Set(add ? this.ui.chosen : [])
    for (const id of ids) chosen.add(id)
    this.sound.click()
    this.set({ chosen, building: null, tool: null, spot: null })
  }
  /** Everybody of one kind here, or everybody. Asking twice lets them go again. */
  chooseKind(kind: string | null): void {
    const planet = this.session.game.planets[this.ui.planet]
    const list = this.ui.tab === 'orbit' ? planet.ships : planet.troops
    const ids = list.filter((one) => one.owner === mine(this.session) && (kind === null || one.kind === kind)).map((one) => one.id)
    const all = ids.length > 0 && ids.every((id) => this.ui.chosen.has(id))
    if (kind === null) return this.choose(all ? [] : ids)
    this.choose(all ? [...this.ui.chosen].filter((id) => !ids.includes(id)) : [...this.ui.chosen, ...ids])
  }
  stance(stance: Stance): void {
    this.order({ do: 'stance', planet: this.ui.planet, ids: [...this.ui.chosen], stance })
  }
  /** The first `count` of every kind asked for, which is all anybody means by "eight troopers". */
  shipsOf(want: Partial<Record<string, number>>): number[] {
    const left = { ...want }
    return this.session.game.planets[this.ui.planet].ships
      .filter((one) => one.owner === mine(this.session) && (left[one.kind] ?? 0) > 0 && (left[one.kind] = (left[one.kind] ?? 0) - 1) >= 0)
      .map((one) => one.id)
  }

  // ------------------------------------------------------------ fingers
  /** The corner cell of the thing in hand when its middle is here. */
  private corner(x: number, y: number): [number, number] | null {
    const { tool } = this.ui
    const at = this.theatre?.cell(x, y)
    if (!at || !tool) return null
    if (tool === 'raze') return aimed(this.session.game.planets[this.ui.planet], at[0], at[1])
    const { size } = BUILDINGS[tool]
    const fit = (value: number) => Math.max(0, Math.min(SIDE - size, Math.floor(value - size / 2 + 0.5)))
    return [fit(at[0]), fit(at[1])]
  }
  hover(x: number, y: number): void {
    const spot = this.corner(x, y)
    if (!spot || (this.ui.spot && this.ui.spot[0] === spot[0] && this.ui.spot[1] === spot[1])) return
    this.set({ spot })
    if (this.working) this.rest(PAUSE)
  }
  get painting(): boolean {
    return (isLaid(this.ui.tool) || this.ui.tool === 'raze') && this.ui.tab === 'surface'
  }
  get boxing(): boolean {
    return this.ui.boxing && this.ui.tab !== 'galaxy'
  }
  get busyHands(): boolean {
    return this.ui.tool !== null
  }

  /** One more cell of street under the finger, with none skipped however fast it went. */
  paint(x: number, y: number): void {
    const spot = this.corner(x, y)
    if (!spot) return
    const stroke = [...this.ui.stroke]
    let [cx, cy] = stroke[stroke.length - 1] ?? spot
    const lay = (px: number, py: number) => {
      if (!stroke.some((one) => one[0] === px && one[1] === py)) stroke.push([px, py])
    }
    if (stroke.length === 0) lay(cx, cy)
    // One axis and then the other: a street has corners, not diagonals.
    while (cx !== spot[0]) lay((cx += Math.sign(spot[0] - cx)), cy)
    while (cy !== spot[1]) lay(cx, (cy += Math.sign(spot[1] - cy)))
    if (stroke.length !== this.ui.stroke.length) this.set({ stroke: stroke.slice(0, 80), spot })
  }
  lift(): void {
    const { tool, stroke, planet } = this.ui
    const done =
      stroke.length > 0 &&
      (tool === 'raze' ? this.order({ do: 'clear', planet, cells: stroke }) : isLaid(tool) && this.order({ do: 'lay', planet, kind: tool, cells: stroke }))
    this.set({ stroke: [], spot: null })
    this.working = this.working || done
    if (this.working) this.rest(PAUSE)
  }
  drop(): void {
    const { tool, spot, planet } = this.ui
    if (!tool || !spot || isLaid(tool) || tool === 'raze') return
    const done = this.order({ do: 'build', planet, kind: tool, x: spot[0], y: spot[1] })
    if (!done) return
    this.set({ spot: null })
    this.rest()
  }

  frame(box: Ui['box'], done: boolean): void {
    if (!done) return this.set({ box })
    const found = box ? (this.theatre?.within(...box) ?? []) : []
    this.set({ box: null, boxing: false })
    if (found.length > 0) this.choose(found)
  }

  /** `direct` is the right button: an order, whatever is under it. */
  tap(x: number, y: number, how: { mouse: boolean; add: boolean; twice: boolean; direct: boolean }): void {
    const hit = this.theatre?.pick(x, y) ?? null
    const { ui } = this
    if (ui.tab === 'galaxy') return this.tapGalaxy(hit)
    if (ui.tool) {
      // The laying and razing tools are strokes; the right button puts anything down.
      if (how.direct || this.ui.tool === 'raze') return how.direct ? this.take(null) : undefined
      const spot = this.corner(x, y)
      if (!spot) return
      const { size } = BUILDINGS[ui.tool as BuildingKind]
      const again = ui.spot && spot[0] >= ui.spot[0] - 1 && spot[0] < ui.spot[0] + size && spot[1] >= ui.spot[1] - 1 && spot[1] < ui.spot[1] + size
      // A finger hides what is under it, so the first tap only shows it there.
      if (how.mouse) {
        this.set({ spot })
        this.drop()
      } else if (again) this.drop()
      else {
        this.sound.click()
        this.set({ spot })
      }
      return
    }
    if (!hit) return
    if ((hit.what === 'troop' || hit.what === 'ship') && hit.owner === mine(this.session) && !how.direct) {
      if (how.twice) {
        const planet = this.session.game.planets[ui.planet]
        const kind = [...planet.troops, ...planet.ships].find((one) => one.id === hit.id)?.kind
        if (kind) this.chooseKind(kind)
        return
      }
      return this.choose([hit.id], how.add)
    }
    if (ui.chosen.size > 0) return this.send(hit, how.direct)
    if (hit.what === 'building') {
      this.sound.click()
      return this.set({ building: hit.id, panel: null })
    }
    if (hit.what === 'planet') return this.visit(ui.planet, 'surface')
    this.set({ building: null, panel: ui.panel === 'menu' ? null : ui.panel })
  }

  private send(hit: NonNullable<Hit>, direct: boolean): void {
    const { ui } = this
    const ours = this.session.game.planets[ui.planet].owner === mine(this.session)
    if (hit.what === 'building' && ours && !direct) return this.set({ building: hit.id, chosen: new Set(), panel: null })
    if (!('x' in hit)) return
    const foe = hit.what === 'troop' || hit.what === 'ship' ? hit.owner !== mine(this.session) : hit.what === 'building' && !ours
    this.order({ do: ui.tab === 'orbit' ? 'steer' : 'march', planet: ui.planet, ids: [...ui.chosen], x: hit.x, y: hit.y, shape: ui.shape, ...(foe && hit.what !== 'ground' ? { at: hit.id } : {}) })
  }

  private tapGalaxy(hit: Hit): void {
    this.sound.click()
    if (hit?.what === 'rock') return this.set({ rock: hit.id, panel: null })
    if (hit?.what !== 'planet') return this.set({ rock: null })
    if (this.ui.panel === 'fleet' && hit.id !== this.ui.planet) return this.set({ target: hit.id })
    this.set({ planet: hit.id, rock: null, target: null, building: null, chosen: new Set() })
  }

  // ------------------------------------------------------------ to the scene
  private aim(): void {
    const { theatre, ui, session } = this
    if (!theatre) return
    const planet = session.game.planets[ui.planet]
    const plan: Show['plan'] =
      ui.tool && ui.tool !== 'raze' && ui.tab === 'surface'
        ? isLaid(ui.tool)
          ? { kind: ui.tool, cells: ui.stroke.length > 0 ? ui.stroke : ui.spot ? [ui.spot] : [], fits: true }
          : { kind: ui.tool, cells: ui.spot ? [ui.spot] : [], fits: ui.spot !== null && refusal(planet, ui.tool, ui.spot[0], ui.spot[1]) === null }
        : null
    const key = `${ui.planet}:${planet.built}:${ui.tool}:${ui.spot}:${ui.stroke.length}`
    if (key !== this.marked.key) this.marked = { key, hints: hintsFor(planet, ui) }
    theatre.game = session.game
    theatre.show = {
      tab: ui.tab, planet: ui.planet, me: mine(session), chosen: ui.chosen, building: ui.building, rock: ui.rock,
      route: ui.panel === 'fleet' && ui.target !== null ? { from: ui.planet, to: ui.target } : null,
      plan, hints: this.marked.hints, cruise: ui.screen === 'cover',
    }
  }
}
