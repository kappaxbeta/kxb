import { faceOf, nameOf } from '../cards'
import { act, begin, freshSeed, rivalOf, scoreOf, sorryNow, type Beat, type Command, type Happening, type Run } from '../rules'
import { startMusic } from './music'
import { popFor } from './pops'
import { EMPTY, keepRun, keepShelf, KEEPSAKES, readRun, readShelf } from './shelf'
import { sound } from './sound'
import { makeSynth, type Synth } from './synth'
import { FIRST, type Said, type View } from './view'
import { t } from '../german'

/**
 * The game as the screen sees it, outside React.
 *
 * A command is carried out at once and saved at once; what comes back is a
 * list of beats, and the desk plays those out one by one so a fight is watched
 * rather than read about. Your own cards never make you wait: another press
 * jumps to the end of what is still playing. Only the rival's turn holds the
 * table, because that is the part you need to see.
 */

/** How long each beat is on screen before the next one, in milliseconds. */
const PAUSE: Partial<Record<Happening['type'], number>> = {
  fight: 350,
  turn: 180,
  move: 480,
  hit: 230,
  zap: 420,
  guard: 200,
  guilt: 200,
  static: 200,
  hype: 260,
  heal: 260,
  junk: 420,
  crowd: 620,
  late: 500,
  won: 1100,
  lost: 1300,
  took: 160,
}

const SPEECH = 3600
const TELL = 1900
const TITLE = 2300

/** Beats that settle something: nothing may be pressed until they are over. */
const settles = (beats: readonly Beat[]) => beats.some(({ what }) => what.type === 'won' || what.type === 'lost' || what.type === 'fight')

export class Desk {
  private view: View = FIRST
  private truth: Run = FIRST.run
  private queue: Beat[] = []
  private readonly timers = new Map<string, number>()
  private readonly lookers = new Set<() => void>()
  private readonly ears = new Set<(what: Happening) => void>()
  private synth: Synth | null = null
  private stopMusic: (() => void) | null = null
  private ids = 0
  private saidLow = false

  look = () => this.view
  first = () => FIRST
  subscribe = (tell: () => void) => {
    this.lookers.add(tell)
    return () => void this.lookers.delete(tell)
  }
  /** For whoever draws sparks and shakes: every beat, as it is shown. */
  hear = (ear: (what: Happening) => void) => {
    this.ears.add(ear)
    return () => void this.ears.delete(ear)
  }

  /** Called once there is a browser. Undone by `close`, and may be called again after it. */
  open() {
    this.synth = makeSynth()
    const saved = readRun()
    // One that is over and has handed out its card has nothing left to go on with.
    const done = saved?.stage.at === 'over' && saved.stage.kept !== null
    this.show({ shelf: readShelf(), saved: done ? null : saved })
  }

  close() {
    for (const timer of this.timers.values()) window.clearTimeout(timer)
    this.timers.clear()
    this.queue = []
    this.stopMusic?.()
    this.stopMusic = null
    this.synth?.dispose()
    this.synth = null
  }

  // --- Runs ------------------------------------------------------------------

  newRun = () => {
    const { shelf } = this.view
    this.start(begin(freshSeed(), shelf.keepsakes))
  }

  resume = () => {
    if (this.view.saved) this.start(this.view.saved, true)
  }

  private start(run: Run, again = false) {
    this.wake()
    this.truth = run
    this.queue = []
    this.saidLow = false
    keepRun(run)
    this.show({ cover: false, run, saved: null, busy: false, panel: null, pops: [], tells: null, says: null, title: null })
    if (run.stage.at !== 'fight') return
    const { talk } = rivalOf(run)
    this.say(run.tries > 1 ? talk.again : talk.hello)
    if (!again) this.announce(run)
  }

  toCover = () => {
    this.settle()
    const done = this.truth.stage.at === 'over' || this.truth.stage.at === 'champion'
    this.show({ cover: true, panel: null, title: null, saved: done ? null : this.truth })
  }

  // --- Playing ---------------------------------------------------------------

  /** Carries a command out. False if it was refused. */
  do = (command: Command): boolean => {
    const { view } = this
    if (view.cover || view.busy) return false
    this.settle()
    const { run, beats } = act(this.truth, command)
    if (beats.length === 0) return false
    this.truth = run
    keepRun(run.stage.at === 'champion' ? null : run)
    this.queue.push(...beats)
    this.show({ busy: command.do === 'end' || settles(beats), panel: null })
    this.next()
    return true
  }

  /** A card pressed: plays it, or says why not. */
  playCard = (uid: number) => {
    if (this.view.busy) return
    if (this.do({ do: 'play', uid })) return
    const card = this.truth.fight.hand.find((one) => one.uid === uid)
    if (!card || this.truth.stage.at !== 'fight') return
    const cost = faceOf(card.id).cost
    const slots = { card: nameOf(card.id), cost, n: this.truth.fight.you.nerve }
    this.tell(cost === 1 ? t('{card} costs 1 nerve. You have {n}.', slots) : t('{card} costs {cost} nerve. You have {n}.', slots))
  }

  /** Jumps to the end of whatever is still being shown. */
  private settle() {
    if (this.queue.length === 0) return
    this.cancel('beat')
    this.queue = []
    this.show({ run: this.truth, busy: false })
  }

  private next = () => {
    const beat = this.queue.shift()
    if (!beat) return this.show({ run: this.truth, busy: false })
    this.happen(beat)
    this.after('beat', PAUSE[beat.what.type] ?? 90, this.next)
  }

  private happen({ what, run }: Beat) {
    const pops = popFor(what).map((pop) => ({ ...pop, id: ++this.ids }))
    this.show({ run, pops: pops.length ? [...this.view.pops.slice(-5), ...pops] : this.view.pops })
    if (this.synth) sound(this.synth, what)
    this.talk(what, run)
    this.ears.forEach((ear) => ear(what))
    if (what.type === 'over' || what.type === 'champion') this.finish(run)
    if (what.type === 'took' && run.stage.at === 'over') this.keepsake(what.id)
  }

  private talk(what: Happening, run: Run) {
    const rival = rivalOf(run)
    switch (what.type) {
      case 'fight':
        this.saidLow = false
        this.say(run.tries > 1 ? rival.talk.again : rival.talk.hello)
        return this.announce(run)
      case 'move':
        return this.tell(t.any(what.name))
      case 'late':
        return this.tell(t('It is getting late. They are getting cranky.'))
      case 'crowd':
        return this.tell(t.any(`The crowd feels bad and throws ${thrown(what.id)}`))
      case 'hit':
      case 'zap':
        if (what.who !== 'them') return
        if (what.n > 0) {
          this.show({ wince: true })
          this.after('wince', 380, () => this.show({ wince: false }))
        }
        if (!this.saidLow && run.fight.them.hp > 0 && run.fight.them.hp < run.fight.them.max * 0.28) {
          this.saidLow = true
          this.say(rival.talk.low)
        }
        return
      case 'won':
        return this.say(rival.talk.beaten)
      case 'lost':
        return this.say(rival.talk.sorry[sorryNow(run)])
    }
  }

  private announce(run: Run) {
    if (run.tries !== 1 || run.rung % 3 !== 0) return
    this.show({ title: run.rung / 3 })
    this.after('title', TITLE, () => this.show({ title: null }))
  }

  // --- What is left behind -----------------------------------------------------

  private finish(run: Run) {
    const { shelf } = this.view
    const best = Math.max(shelf.best, scoreOf(run))
    // Somebody who made it does not need the help any more.
    this.keep({ best, keepsakes: run.stage.at === 'champion' ? [] : shelf.keepsakes })
  }

  private keepsake(id: string) {
    const { shelf } = this.view
    this.keep({ ...shelf, keepsakes: [...shelf.keepsakes, id].slice(-KEEPSAKES) })
  }

  private keep(shelf: typeof EMPTY) {
    keepShelf(shelf)
    this.show({ shelf })
  }

  // --- The rest of the screen --------------------------------------------------

  turnTo = (panel: View['panel']) => this.show({ panel })
  popped = (id: number) => this.show({ pops: this.view.pops.filter((pop) => pop.id !== id) })
  toggleSound = () => {
    const muted = !this.view.muted
    this.synth?.setMuted(muted)
    this.show({ muted })
  }

  private wake() {
    this.synth?.unlock()
    if (this.synth && !this.stopMusic) this.stopMusic = startMusic(this.synth)
  }

  private words = (text: string): Said => ({ id: ++this.ids, text })
  private say(text: string) {
    this.show({ says: this.words(t.any(text)) })
    this.after('says', SPEECH, () => this.show({ says: null }))
  }
  private tell(text: string) {
    this.show({ tells: this.words(text) })
    this.after('tells', TELL, () => this.show({ tells: null }))
  }

  private show(change: Partial<View>) {
    this.view = { ...this.view, ...change }
    this.lookers.forEach((tell) => tell())
  }

  private after(name: string, ms: number, then: () => void) {
    this.cancel(name)
    this.timers.set(name, window.setTimeout(then, ms))
  }
  private cancel(name: string) {
    window.clearTimeout(this.timers.get(name))
    this.timers.delete(name)
  }
}

function thrown(id: string): string {
  const { name } = faceOf(id)
  return `${name.charAt(0).toLowerCase()}${name.slice(1)}.`
}
