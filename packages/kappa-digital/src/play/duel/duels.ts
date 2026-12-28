import { faceOf, nameOf } from '@kxb/pity-deck/cards'
import { act, begin, hear, lay, meet, pass, standing, type Beat, type Command, type Happening, type Match, type Run } from '@kxb/pity-deck/rules'
import { popFor } from '@kxb/pity-deck/pops'
import { t } from '../../german'
import type { DuelWord, Guest, Word } from '../../net'
import type { Theatre } from '../../scene'
import { foeOf, freshSeed, keepCard, offerOf, tally, type Place, type Ring, type Village, type Who } from '../../village'
import type { Office } from '../office'
import type { Bout, Seat } from './bout'
import { differences } from './differences'
import { Show } from './show'

/** How long each blow is on screen before the next, in seconds. */
const PAUSE: Partial<Record<Happening['type'], number>> = { fight: 0.5, turn: 0.2, play: 0.2, move: 0.5, hit: 0.32, zap: 0.45, guard: 0.32, guilt: 0.3, static: 0.32, hype: 0.35, heal: 0.35, junk: 0.45, crowd: 0.6, late: 0.6, won: 1.7, lost: 1.7 }
const AGAIN = 1.5
/** Nothing heard for this long, and whoever it was has gone. */
const GONE = 20
const ASKS = 20

/** Another player on the other side of the table. */
interface Person {
  id: string
  match: number
  game: Match
  count: number
  card: string | null
  /** The last of theirs we have shown. */
  seen: number
  since: number
  quiet: number
  quit: boolean
}

/**
 * Card fights: with a neighbour, whose moves the rules make, or with another
 * player, who makes their own. The rules are Pity Deck's and settle everything
 * at once; what comes back is a list of blows, and this plays them out one by
 * one so that a fight is watched rather than read about.
 */
export class Duels {
  place: Place = 'out'
  ring: Ring | null = null
  show: Show | null = null
  private truth: Run | null = null
  private person: Person | null = null
  private queue: (Beat & { theirs?: boolean })[] = []
  private wait = 0
  private ids = 0
  private low = false
  private ended = false
  /** Lay down before anything had happened. */
  private feigned = false
  private asked = { since: 0, for: 0 }

  constructor(
    private office: Office,
    private lend: {
      mine(): Village
      theatre(): Theatre | null
      guests(): ReadonlyMap<string, Guest>
      send(word: Word & { to: string; match: number }): void
      /** Puts both of them where there is room, and everything else away. */
      enter(): { place: Place; ring: Ring }
      leave(): void
      rocket(at: { x: number; y: number; z: number }): void
      keep(): void
    },
  ) {}

  private get bout(): Bout | null {
    return this.office.read().bout
  }
  private draw(part: Partial<Bout>): void {
    const { bout } = this
    if (bout) this.office.show({ bout: { ...bout, ...part } })
  }

  /* ---- beginning ---- */
  private open(who: Who | null, name: string, run: Run, key: string, says: string | null): void {
    const { place, ring } = this.lend.enter()
    this.place = place
    this.ring = ring
    this.show = new Show(this.lend.theatre, this.office.sound, ring, key)
    this.truth = run
    this.queue = []
    this.wait = 0
    this.low = false
    this.ended = false
    this.feigned = false
    this.office.sound.play('duel')
    this.lend.theatre()?.lens.rip()
    const theirs = this.person !== null && !this.person.game.mine
    this.office.show({
      panel: 'duel', talk: null, dare: null,
      bout: { who, name, run, busy: theirs, theirs, says, tells: { id: ++this.ids, text: theirs ? t('{name} GOES FIRST', { name: name.toUpperCase() }) : t('YOUR TURN') }, pops: [], cast: null, result: null },
    })
  }
  fight(who: Who): void {
    if (this.bout) return
    const { duel } = this.lend.mine()
    const foe = foeOf(who, duel.won[who] ?? 0)
    this.person = null
    this.open(who, foe.name, begin(freshSeed(), duel.cards, { foe, losses: Math.min(5, duel.lost) }), who, duel.won[who] || duel.lost ? foe.talk.again : foe.talk.hello)
  }

  /* ---- other players ---- */
  dare(id: string): void {
    const guest = this.lend.guests().get(id)
    if (!guest || this.bout || this.office.read().dare) return
    const match = freshSeed()
    this.office.sound.play('open')
    this.asked = { since: 0, for: 0 }
    this.lend.send({ does: 'dare', to: id, match })
    this.office.show({ dare: { id, name: guest.name, match, ours: true }, panel: null })
  }
  /** Yes or no to somebody who asked, or never mind to our own asking. */
  answer(yes: boolean): void {
    const { dare } = this.office.read()
    if (!dare) return
    if (yes && !dare.ours) return this.versus(dare.id, dare.name, dare.match, true)
    this.lend.send({ does: 'no', to: dare.id, match: dare.match })
    this.office.sound.play('close')
    this.office.show({ dare: null })
  }
  /** Whoever was asked goes first. */
  private versus(id: string, name: string, match: number, first: boolean): void {
    const { duel } = this.lend.mine()
    const game = meet(freshSeed(), name, duel.cards, Math.min(5, duel.lost), first)
    this.person = { id, match, game, count: 0, card: null, seen: 0, since: 0, quiet: 0, quit: false }
    this.open(null, name, game.run, `guest:${id}`, null)
    // The first word is also the yes.
    this.tellThem()
  }
  heard(word: DuelWord): void {
    const { dare } = this.office.read()
    const { person } = this
    if (word.does === 'dare') {
      const guest = this.lend.guests().get(word.from)
      if (!guest || (dare?.id === word.from && dare.match === word.match)) return
      if (this.bout && person?.id === word.from && person.match === word.match) return
      if (this.bout || dare) return this.lend.send({ does: 'no', to: word.from, match: word.match })
      this.office.sound.play('talk')
      this.asked = { since: 0, for: 0 }
      return this.office.show({ dare: { id: word.from, name: guest.name, match: word.match, ours: false } })
    }
    if (dare && dare.id === word.from && dare.match === word.match) {
      if (word.does === 'stand' && dare.ours) this.versus(word.from, dare.name, word.match, false)
      else if (word.does !== 'stand') {
        this.office.show({ dare: null })
        return this.office.say(dare.ours ? t('{name} would rather not. Nobody has to.', { name: dare.name }) : t('{name} has thought better of it.', { name: dare.name }))
      }
    }
    const { person: other } = this
    if (!other || other.id !== word.from || other.match !== word.match || !this.truth) return
    other.quiet = 0
    if (word.does !== 'stand') return this.walkover()
    // Once it is decided here, nothing they say can undecide it.
    if (this.ended || other.quit || this.truth.stage.at !== 'fight') return
    const before = other.game
    const { match, beats } = hear(before, word.stand)
    if (match === before) return
    other.game = match
    this.truth = match.run
    if (word.card && word.count > other.seen) this.queue.push({ what: { type: 'play', id: word.card }, run: this.bout?.run ?? match.run, theirs: true })
    other.seen = Math.max(other.seen, word.count)
    for (const what of differences(before.run, match.run)) this.queue.push({ what, run: match.run })
    this.queue.push(...beats)
    this.draw({ theirs: !match.mine })
  }
  /** They have given up, or gone. */
  private walkover(): void {
    if (this.ended || !this.truth || this.truth.stage.at !== 'fight') return
    const run = structuredClone(this.truth)
    run.stage = { at: 'won', offer: [] }
    this.truth = run
    this.queue.push({ what: { type: 'won' }, run })
    this.draw({ busy: true })
  }
  private tellThem(): void {
    const { person } = this
    if (!person) return
    person.since = 0
    if (person.quit) this.lend.send({ does: 'quit', to: person.id, match: person.match })
    else this.lend.send({ does: 'stand', to: person.id, match: person.match, stand: standing(person.game), card: person.card, count: person.count })
  }

  /* ---- playing ---- */
  private carry(command: Command): boolean {
    const { bout, truth, person } = this
    if (!bout || !truth || bout.busy || bout.result) return false
    // Your own cards never make you wait: what is still landing lands now.
    while (this.queue.length > 0) this.next()
    if (person) {
      if (command.do === 'play') {
        const { match, beats } = lay(person.game, command.uid)
        if (beats.length === 0) return false
        person.game = match
        person.count += 1
        person.card = beats.flatMap(({ what }) => (what.type === 'play' ? what.id : []))[0] ?? null
        this.queue.push(...beats)
      } else if (command.do === 'end') person.game = pass(person.game)
      this.truth = person.game.run
      this.tellThem()
    } else {
      const { run, beats } = act(truth, command)
      if (beats.length === 0) return false
      this.truth = run
      this.queue.push(...beats)
    }
    const theirs = person !== null && !person.game.mine
    this.draw({ busy: command.do === 'end' || this.truth!.stage.at !== 'fight', theirs, tells: null, ...(theirs ? { run: this.truth! } : {}) })
    this.wait = 0
    if (this.queue.length > 0) this.next()
    return true
  }
  playCard = (uid: number): void => {
    const { bout } = this
    if (!bout || bout.busy || bout.result || this.carry({ do: 'play', uid })) return
    const card = this.truth?.fight.hand.find((one) => one.uid === uid)
    if (!card || !this.truth) return
    this.office.sound.play('no')
    this.tell(faceOf(card.id).cost > this.truth.fight.you.nerve ? t('NOT ENOUGH NERVE. END YOUR TURN.') : t('NOT THAT ONE, NOT NOW.'))
  }
  nth(index: number): void {
    const card = this.bout?.run.fight.hand[index]
    if (card) this.playCard(card.uid)
  }
  end = (): void => void this.carry({ do: 'end' })
  /** Lies down. It counts as losing, and somebody will be very sorry. */
  giveUp(): void {
    const { bout, person, truth } = this
    if (!bout || bout.result || this.ended || !truth || truth.stage.at !== 'fight') return
    this.queue = []
    // Real pity has to be earned. Whoever drops at once gets the small kind.
    this.feigned = truth.fight.turn < 3
    const { run, beats } = act(truth, { do: 'lie-down' })
    if (person) {
      person.quit = true
      this.tellThem()
    }
    this.truth = run
    this.queue.push(...beats)
    this.draw({ busy: true, theirs: false })
  }

  /* ---- showing ---- */
  private tell(text: string): void {
    this.draw({ tells: { id: ++this.ids, text } })
  }
  private next(): void {
    const beat = this.queue.shift()
    const { bout, show } = this
    if (!beat || !bout || !show) return
    const { what, run } = beat
    const part: Partial<Bout> = { run }
    const pops = popFor(what).map((one) => ({ ...one, id: ++this.ids }))
    if (pops.length > 0) part.pops = [...bout.pops.slice(-7), ...pops]
    const coming = this.queue[0]?.what
    this.wait = PAUSE[what.type] ?? 0
    if (what.type === 'play') {
      const { theirs = false } = beat
      const actor: Seat = theirs ? 'them' : 'you'
      const aimed = theirs ? coming?.type === 'hit' || coming?.type === 'static' : faceOf(what.id).effects.some((one) => one.do === 'hit' || one.do === 'static' || one.do === 'guilt')
      part.cast = { id: ++this.ids, card: what.id, who: actor }
      show.cast(actor, what.id, aimed ? 0.22 : 0.6, aimed)
    } else if (what.type === 'move') {
      part.tells = { id: ++this.ids, text: what.name.toUpperCase() }
      const aimed = coming?.type === 'hit' || coming?.type === 'static'
      if (coming?.type !== 'junk') show.cast('them', null, aimed ? 0.45 : 0.6, aimed)
    } else if (what.type === 'turn') part.tells = { id: ++this.ids, text: t('YOUR TURN') }
    else if (what.type === 'late') part.tells = { id: ++this.ids, text: t('IT IS LATE. EVERYBODY HITS HARDER.') }
    else if (what.type === 'crowd') part.tells = { id: ++this.ids, text: t('SOMEBODY THROWS YOU {card}', { card: nameOf(what.id).toUpperCase() }) }
    show.happen(what)
    const talk = run.foe?.talk
    if (what.type === 'won') {
      part.says = talk?.beaten || null
      part.tells = { id: ++this.ids, text: t('YOU WIN!') }
      if (this.ring) for (const side of [-1.6, 1.6]) this.lend.rocket({ x: this.ring.x + side, y: this.ring.y, z: this.ring.z - 0.8 })
    } else if (what.type === 'lost') {
      part.says = null
      part.tells = { id: ++this.ids, text: t('YOU LOSE. BEAUTIFULLY.') }
    } else if (!this.low && talk?.low && run.fight.them.hp > 0 && run.fight.them.hp < run.fight.them.max * 0.35) {
      this.low = true
      part.says = talk.low
    }
    this.draw(part)
  }

  /** Once a frame while there is a fight, or somebody has asked for one. */
  update(dt: number): void {
    const { dare } = this.office.read()
    if (dare) {
      this.asked.since += dt
      this.asked.for += dt
      if (!this.lend.guests().has(dare.id) || this.asked.for > ASKS) {
        this.office.show({ dare: null })
        if (dare.ours) this.office.say(t('{name} has not answered. Perhaps they are dancing.', { name: dare.name }))
      } else if (dare.ours && this.asked.since > AGAIN) {
        this.asked.since = 0
        this.lend.send({ does: 'dare', to: dare.id, match: dare.match })
      }
    }
    const { bout, person } = this
    if (!bout || !this.truth) return
    this.show?.update(dt)
    if (person) {
      person.since += dt
      person.quiet += dt
      if (person.since > AGAIN) this.tellThem()
      if (!this.ended && this.truth.stage.at === 'fight' && person.quiet > GONE) {
        this.office.say(t('{name} has wandered off. Nobody lost.', { name: bout.name }))
        return this.close()
      }
    }
    if (this.wait > 0) this.wait -= dt
    if (this.wait > 0) return
    if (this.queue.length > 0) return this.next()
    if (this.truth.stage.at !== 'fight') return this.finish()
    const busy = person !== null && !person.game.mine
    if (bout.busy !== busy) this.draw({ busy, run: this.truth })
  }

  /* ---- and after ---- */
  private finish(): void {
    if (this.ended || !this.truth) return
    this.ended = true
    const { stage } = this.truth
    const won = stage.at === 'won'
    const bits = tally(this.lend.mine(), this.bout?.who ?? null, won)
    const offer = this.feigned ? offerOf('sorry', Math.random) : 'offer' in stage && stage.offer.length > 0 ? [...stage.offer] : offerOf('plain', Math.random)
    const sorry = this.feigned ? t('You lay down before I had even started. Suspicious. But sorry.') : stage.at === 'lost' ? this.truth.foe?.talk.sorry[stage.sorry] : undefined
    this.office.changed()
    this.lend.keep()
    if (bits) this.office.sound.play('coin')
    this.draw({ result: { won, bits, offer, feigned: this.feigned }, busy: true, run: this.truth, ...(sorry ? { says: sorry } : {}) })
  }
  /** One of the cards on offer, or none of them. */
  choose(card: string | null): void {
    const { bout } = this
    if (!bout?.result) return
    if (card && bout.result.offer.includes(card)) {
      keepCard(this.lend.mine(), card)
      this.office.sound.play('bar')
      this.office.changed()
      this.lend.keep()
    }
    this.close()
    if (card) this.office.say(t('{card} is in your deck.', { card: nameOf(card) }))
  }
  close(): void {
    if (!this.bout) return
    this.truth = null
    this.person = null
    this.queue = []
    this.ring = null
    this.show = null
    this.lend.leave()
    this.office.sound.play('close')
    this.office.show({ bout: null, panel: null })
  }
  /** How the two of them are standing, for the picture. */
  pose(): { who: Who | null; guest: string | null; me: ReturnType<Show['stand']>; them: ReturnType<Show['stand']>; over: 'won' | 'lost' | null } | null {
    const { bout, show, person } = this
    if (!bout || !show) return null
    const stage = bout.run.stage.at
    return { who: bout.who, guest: person?.id ?? null, me: show.stand('you'), them: show.stand('them'), over: stage === 'won' || stage === 'lost' ? stage : null }
  }
}
