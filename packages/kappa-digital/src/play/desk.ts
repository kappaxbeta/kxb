import type { XpHost } from '@kxb/xp/host'
import { POSES } from '../net'
import { moneyTip } from './money'
import { t } from '../german'
import { DANCES, nightAt, perch, Theatre, type Frame, type Move } from '../scene'
import {
  arrive, begin, buy, dig, doorway, freshSeed, give, grant, granted, groundAt, have, HOUSE, HOUSES, isTreat, kindOf, lift, live, liveliness, moveIn, nameOf, neighbours,
  PACE, pick, plant, PLANTS, put, restHere, ringNear, ripe, roomOf, sell, solidsIn, sortOf, TRACKS, TREATS, tune, walk, wishOf,
  type Body, type Item, type Kind, type Person, type Place, type Pose, type Rest, type Shape, type ShapeKind, type Solid, type Village, type Who, type Wish,
} from '../village'
import { Builder } from './builder'
import { Chatter, voiceOf, type Chat } from './chats'
import { Duels } from './duel/duels'
import type { Bout, Dare } from './duel/bout'
import { deedsAt, ghostOf, type Deed, type Standing } from './deeds'
import { Haze } from './haze'
import { Keeper, type Kept } from './keep'
import { BAR_NEWS } from './news'
import { blank, PostOffice, type Draft } from './post-office'
import { Sound } from './sound'
import { countsOf, Stash, type Counts } from './stash'
import { NOBODY, Visits, type Company } from './visits'
import { Workshop } from './workshop'

export type Panel = 'pockets' | 'shop' | 'talk' | 'lab' | 'menu' | 'mail' | 'build' | 'friends' | 'say' | 'robot' | 'stash' | 'duel' | null
export interface Talk {
  who: Who
  line: string
  /** What can be said back; empty once something has been. */
  answers: Chat['answers']
  wish: Wish | null
  granted: boolean
}
/** What the screens draw. A new one each time something in it changes. */
export interface Desktop {
  screen: 'loading' | 'cover' | 'village'
  /** Whether there is a village to come back to. */
  before: boolean
  village: Village
  place: Place
  panel: Panel
  deeds: Deed[]
  hand: Item | null
  resting: boolean
  /** The shape in hand, how many it is combined with, how many more touch it, and what they are worth. */
  held: Shape | null
  parts: number
  touch: number
  worth: number
  /** What bringing back the last scrap would cost. */
  scrapped: number
  draft: Draft
  /** The letter being read, and what has just been unwrapped from it. */
  letter: number | null
  found: Item | null
  talk: Talk | null
  company: Company
  /** What the player has just said to everybody here. */
  said: { text: string; until: number } | null
  /** How much of the robot's goods is in the player's own pockets, wherever they are. */
  stash: Counts
  /** Something from the robot has not worn off yet. */
  hazy: boolean
  /** A card fight, and somebody asking for one. */
  bout: Bout | null
  dare: Dare | null
  toast: { text: string; id: number } | null
  bars: number
  lively: number
  kept: Kept
  sound: boolean
  music: boolean
}
const GLOW = 14
/** What only works in the player's own village. */
const OWN: Panel[] = ['pockets', 'shop', 'lab', 'mail', 'build', 'robot']

/**
 * The village while it is being played: the loop, the player's body, what is in
 * their hand and which window is open. Letters, the house and the shapes each
 * have somebody of their own to look after them. No React in here; the screens
 * read `read()` and call what they need.
 */
/** The usual look from behind. North of a house the eye comes in closer and higher, instead of looking at the back of its roof. */
function over(me: { x: number; y: number; z: number }) {
  const at = { x: me.x, y: me.y + 1.1, z: me.z - 0.6 }
  const [reach, tilt] = [10.5, 0.42]
  const back = Math.min(...HOUSES.filter((one) => one.z > me.z && Math.abs(one.x - me.x) < HOUSE.w / 2 + 2).map((one) => one.z - HOUSE.d / 2 - 0.4 - at.z))
  if (back >= reach * Math.cos(tilt)) return { ...at, reach, tilt }
  const steep = Math.min(0.92, Math.acos(Math.max(0, Math.min(1, back / 8.5))))
  return { ...at, tilt: Math.max(tilt, steep), reach: Math.max(6.5, Math.min(reach, back / Math.cos(steep))) }
}

export class Desk {
  readonly sound = new Sound()
  readonly mail: PostOffice
  readonly builder: Builder
  readonly workshop: Workshop
  readonly visits: Visits
  readonly haze: Haze
  readonly stash: Stash
  readonly duels: Duels
  theatre: Theatre | null = null
  /** Where the thumb or the keys want to go, each from -1 to 1. */
  readonly want = { x: 0, z: 0, jump: false }

  private village: Village
  private body: Body
  private place: Place = 'out'
  private rest: Rest | null = null
  private people: Person[]
  private solids: Solid[] = []
  private stale = true
  private hand: Item | null = null
  private turn = 0
  private dance: number | null = null
  private glow = { until: 0, colour: '' }
  private dry = { x: 0, z: 0 }
  private hummed = new Set<number>()
  private stride = 0
  private chatter = new Chatter()
  private unsaved = 0
  private sinceSave = 0
  private keeper: Keeper
  private key = ''
  private listeners = new Set<() => void>()
  private now: Desktop

  constructor(host: XpHost | undefined, seed: number) {
    this.village = begin(seed, 'dragon', '', 0)
    this.body = this.bodyOf(this.village)
    this.people = moveIn(this.village)
    this.keeper = new Keeper(host, (newer) => {
      this.adopt(newer)
      this.say(t('This village was played on in another window. Caught up.'))
    })
    const office = {
      sound: this.sound, village: () => this.village, read: this.read, show: (part?: Partial<Desktop>) => this.show(part), changed: () => this.changed(), say: (text: string) => this.say(text), empty: () => this.empty(),
      burst: (colour: string, count: number, at = { ...this.body, y: this.body.y + 1 }) => this.theatre?.motes.throw(at.x, at.y, at.z, colour, count, 2.6),
    }
    this.mail = new PostOffice(office)
    this.builder = new Builder(office)
    this.workshop = new Workshop(office)
    this.haze = new Haze(office)
    this.visits = new Visits(host, office, this.swap, (rocket) => this.stash.light(rocket), (word) => this.duels.heard(word))
    this.stash = new Stash(office, this.haze, {
      mine: () => this.visits.mine,
      ahead: () => ({ place: this.place, x: this.body.x + Math.sin(this.body.face) * 0.9, y: Math.max(0, this.body.y), z: this.body.z + Math.cos(this.body.face) * 0.9 }),
      lit: (rocket) => this.visits.gate.boom(rocket),
      // Away from home nothing else saves, and what has been used is used.
      keep: this.keep,
    })
    this.duels = new Duels(office, {
      mine: () => this.visits.mine,
      theatre: () => this.theatre,
      guests: () => this.visits.gate.guests,
      send: (word) => this.visits.gate.duel(word),
      enter: () => {
        this.letGo()
        if (this.rest) this.stand()
        this.hand = null
        this.dance = null
        this.solids = solidsIn(this.village, this.place)
        return { place: this.place, ring: ringNear(this.village, this.place, this.solids, this.body) }
      },
      // Nobody has moved, as far as their feet are concerned: both are back where they met.
      leave: () => {},
      rocket: (at) => {
        const now = Date.now()
        this.stash.light({ id: now + at.x, place: this.place, ...at, at: now, seed: Math.floor(Math.random() * 1000) })
      },
      keep: this.keep,
    })
    this.now = {
      screen: 'loading', before: false, village: this.village, place: 'out', panel: null, deeds: [], hand: null, resting: false, held: null, parts: 0, touch: 0, worth: 0, scrapped: 0, draft: blank('turtle'), letter: null, found: null, talk: null, company: NOBODY, said: null, bout: null, dare: null, hazy: false, toast: null,
      bars: 1, lively: 0, kept: 'browser', sound: true, music: this.sound.music, stash: countsOf(this.village),
    }
  }

  /** Away from home nothing else saves, and what has been used or won there is still ours. */
  private keep = (): void => {
    if (this.visits.away) void this.keeper.save(structuredClone(this.visits.mine))
  }

  /* ---- for React ---- */
  read = (): Desktop => this.now
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }
  private show(part: Partial<Desktop> = {}): void {
    this.now = {
      ...this.now, village: { ...this.village }, place: this.place, hand: this.hand, resting: this.rest !== null, ...this.workshop.look(), bars: this.village.peak,
      kept: this.keeper.kept, stash: countsOf(this.visits.mine), ...part,
    }
    for (const listener of this.listeners) listener()
  }
  say(text: string): void {
    this.show({ toast: { text, id: (this.now.toast?.id ?? 0) + 1 } })
  }
  hush(id: number): void {
    if (this.now.toast?.id === id) this.show({ toast: null })
  }

  /* ---- coming and going ---- */
  open(element: HTMLElement): () => void {
    this.theatre = new Theatre(element, this.frame)
    void this.keeper.load().then((village) => {
      // Only a village nobody has started playing yet can be exchanged for the kept one.
      if (this.now.screen !== 'loading') return
      this.adopt(village ?? begin(this.village.seed, this.village.me.kind, this.village.me.colour, Date.now()))
      this.show({ screen: 'cover', before: village !== null })
    })
    return () => {
      this.leave()
      this.theatre?.dispose()
      this.theatre = null
      this.visits.gate.shut()
      this.sound.close()
    }
  }
  leave(): void {
    if (this.now.screen === 'village' && this.sinceSave > 0) this.save()
  }
  private adopt(village: Village): void {
    this.village = village
    this.place = village.at.place
    this.body = this.bodyOf(village)
    this.people = moveIn(village)
    this.rest = null
    this.workshop.forget()
    this.hand = null
    this.stale = true
    this.dry = { x: village.at.x, z: village.at.z }
    this.show({ draft: blank(neighbours(village.me.kind)[0]), letter: null, found: null })
  }
  /** Somebody else's village, or our own again. */
  private swap = (village: Village, how: 'arrive' | 'stay' | 'home'): void => {
    if (how !== 'stay') this.duels.close()
    if (how !== 'stay') {
      this.theatre?.lens.rip()
      this.adopt(how === 'home' ? village : { ...village, at: { place: 'out', x: 0, y: 0, z: 23.5, face: Math.PI } })
      return this.show({ panel: null, talk: null })
    }
    // Whatever they are sitting on may just have been taken away.
    if (this.rest?.on && !village.things.some((one) => one.id === this.rest?.on?.id)) this.stand()
    if (village.me.kind !== this.village.me.kind) this.people = moveIn(village)
    this.village = village
    this.stale = true
    this.show()
  }
  private bodyOf = ({ at }: Village): Body => ({ x: at.x, y: at.y, z: at.z, face: at.face, rise: 0, aloft: false })

  wear(kind: Kind, colour: string): void {
    const moved = kind !== this.village.me.kind
    this.village.me = { kind, colour }
    if (moved) this.people = moveIn(this.village)
    this.show()
  }
  start(fresh: boolean, visit?: string): void {
    this.sound.wake()
    this.sound.play('door')
    this.theatre?.lens.rip()
    if (fresh) this.adopt(begin(freshSeed(), this.village.me.kind, this.village.me.colour, Date.now()))
    else this.adopt(this.village)
    this.show({ screen: 'village', before: true, panel: null })
    if (fresh) this.say(t('Welcome. Shake the trees, sell the fruit to the vendor, and build yourself a house.'))
    this.save()
    if (!visit) return
    // If nobody is at home the window says so, over the player's own village.
    this.show({ panel: 'friends' })
    void this.visits.look().then(() => {
      if (this.now.company.known) void this.visits.visit(visit)
    })
  }
  toCover(): void {
    this.duels.close()
    if (this.visits.away) this.visits.leave()
    this.letGo()
    this.save()
    this.show({ screen: 'cover', panel: null, talk: null })
  }

  private changed(): void {
    this.stale = true
    if (this.visits.away) return this.show()
    this.visits.gate.touch()
    this.unsaved = Math.max(this.unsaved, 0.001)
    const news = tune(this.village, Date.now())
    this.show()
    if (!news) return
    this.sound.play('bar')
    this.theatre?.motes.throw(this.body.x, this.body.y + 1.2, this.body.z, '#fffb96', 50, 3, 4, 0.7)
    this.say(t.any(BAR_NEWS[news]))
  }
  private save(): void {
    // Somebody else's village is theirs to keep.
    if (this.visits.away) return
    this.village.at = { place: this.place === 'home' ? 'home' : 'out', x: this.body.x, y: Math.max(0, this.body.y), z: this.body.z, face: this.body.face }
    // Whoever leaves from a neighbour's house or the club is found in front of it.
    if (this.place !== 'home' && this.place !== 'out') this.village.at = { place: 'out', ...arrive(this.village, this.place, 'out') }
    this.unsaved = 0
    this.sinceSave = 0
    void this.keeper.save(structuredClone(this.village)).then(() => this.keeper.kept !== this.now.kept && this.show())
  }

  /* ---- windows ---- */
  panel(panel: Panel): void {
    // A fight has a way out of its own.
    if (this.now.bout) return
    const next = this.now.panel === panel ? null : panel
    if (this.visits.away && next && OWN.includes(next)) return this.say(t('That can wait until you are home. You are visiting.'))
    if (this.now.panel === 'lab' && next !== 'lab') this.letGo()
    this.sound.play(next ? 'open' : 'close')
    if (next === 'mail') this.mail.address()
    if (next === 'friends') void this.visits.look()
    this.show({ panel: next, talk: null, letter: null, found: null })
  }
  band(): void {
    this.sound.setMusic(!this.sound.music)
    this.show({ music: this.sound.music })
    this.say(this.sound.music ? t('Music on.') : t('Music off. Put on your own.'))
  }
  quiet(): void {
    this.sound.set(!this.sound.on)
    this.show({ sound: this.sound.on })
  }
  take(item: Item | null): void {
    this.hand = item && have(this.village, item) > 0 ? item : null
    this.sound.play(item ? 'lift' : 'close')
    this.show({ panel: null })
  }
  buy(item: Item): void {
    this.sound.play(buy(this.village, item) ? 'coin' : 'no')
    this.changed()
  }
  sell(item: Item, count = 1): void {
    this.sound.play(sell(this.village, item, count) > 0 ? 'coin' : 'no')
    if (this.hand && have(this.village, this.hand) < 1) this.hand = null
    this.changed()
  }
  tip = (): string => moneyTip(this.village, Date.now())
  /** Somebody has pressed the number of bits they have, which is always the same question. */
  money(): void {
    this.say(this.tip())
  }
  sellCrops(): void {
    let sum = 0
    for (const item of Object.keys(this.village.pockets) as Item[]) if (sortOf(item) === 'fruit' || sortOf(item) === 'flower') sum += sell(this.village, item, 999)
    this.sound.play(sum ? 'coin' : 'no')
    if (this.hand && have(this.village, this.hand) < 1) this.hand = null
    this.changed()
    if (sum) this.say(t('Sold it all for {n} bits.', { n: sum }))
  }

  /* ---- doing things ---- */
  private standing(): Standing {
    const { village, place, hand, turn, rest, people, solids } = this
    return { village, place, guest: this.visits.away, me: this.body, hand, turn, rest, people, solids, guests: [...this.visits.gate.guests.values()].filter((one) => one.place === place).map(({ from, name, at }) => ({ id: from, name, x: at.x, z: at.z })), now: Date.now() }
  }
  /** Does the first, second or third thing on offer. */
  press(index: number): void {
    if (this.now.screen !== 'village' || this.workshop.held) return
    const deed = this.now.deeds[index]
    if (deed) this.do(deed)
    else if (index === 0 && this.hand && sortOf(this.hand) !== 'flower') {
      this.sound.play('no')
      this.say(sortOf(this.hand) === 'seed' ? t('It wants earth, with nothing else on it.') : t('It does not fit there.'))
    }
  }
  private do(deed: Deed): void {
    const { village, body, theatre, sound } = this
    const now = Date.now()
    const puff = (x: number, y: number, z: number, colour: string, count = 14) => theatre?.motes.throw(x, y, z, colour, count, 1.6)
    switch (deed.does) {
      case 'talk': return this.talk(deed.who)
      case 'dare': return this.duels.dare(deed.id)
      case 'shop': return this.panel('shop')
      case 'mail': return this.panel('mail')
      case 'build': return this.panel('build')
      case 'robot': return this.panel('robot')
      case 'club': {
        const { club } = village
        const next = deed.track ? { on: club.on, track: (club.track + 1) % TRACKS.length } : { on: !club.on, track: club.track }
        sound.play('build')
        this.visits.club(next)
        return this.say(!next.on ? t('Lights off. Somebody at the back says aww.') : deed.track ? t('Now playing: {track}', { track: t.any(TRACKS[next.track]) }) : t('LIGHTS! TECHNO! Press C to dance.'))
      }
      case 'up': return this.stand()
      case 'turn': return this.spin()
      case 'eat': {
        if (!this.hand) return
        const treat = kindOf(this.hand)
        if (isTreat(treat)) {
          theatre?.act('use')
          return this.stash.use(treat)
        }
        const { colour } = PLANTS[kindOf(this.hand)]
        give(village, this.hand, -1)
        this.glow = { until: now + GLOW * 1000, colour }
        theatre?.act('use')
        sound.play('eat')
        puff(body.x, body.y + 1, body.z, colour, 24)
        this.empty()
        break
      }
      case 'plant': {
        if (!plant(village, deed.kind, deed.x, deed.z, now)) return
        theatre?.act('pick')
        sound.play('plant')
        puff(deed.x, 0.1, deed.z, PLANTS[deed.kind].colour)
        this.empty()
        break
      }
      case 'put': {
        if (!put(village, this.place, this.solids, deed.kind, this.turn, deed.x, deed.z, body.y)) return
        sound.play('put')
        puff(deed.x, body.y + 0.1, deed.z, '#01e6ff')
        this.empty()
        break
      }
      case 'pick': {
        const { colour, tree, crop, note } = PLANTS[deed.plant.kind]
        const count = pick(village, deed.plant, now)
        if (!count) return
        theatre?.act('use')
        sound.play(tree ? 'shake' : 'pick')
        if (!tree) sound.hum(note)
        puff(deed.plant.x, tree ? 1.5 : 0.6, deed.plant.z + 0.4, colour, 26)
        this.changed()
        return this.say(t('+{n} {crop}', { n: count, crop: t.any(crop) }))
      }
      case 'dig': {
        dig(village, deed.plant)
        sound.play('lift')
        puff(deed.plant.x, 0.1, deed.plant.z, '#a67cf0')
        break
      }
      case 'lift': {
        if (!lift(village, deed.thing)) return
        sound.play('lift')
        puff(deed.thing.x, deed.thing.y + 0.3, deed.thing.z, '#ff71ce')
        break
      }
      case 'rest': return this.settle(deed.rest)
      case 'shape': {
        this.workshop.take(deed.shape)
        sound.play('open')
        this.show({ panel: 'lab', talk: null })
        return
      }
    }
    this.changed()
  }
  private empty(): void {
    if (this.hand && have(this.village, this.hand) < 1) this.hand = null
  }
  jump(): void {
    this.want.jump = true
  }
  spin(): void {
    this.turn = (this.turn + 1) % 4
    this.sound.play('turn')
    this.show()
  }

  /** Into a dance, on to the next one, and out again by walking off. */
  boogie(): void {
    if (this.now.screen !== 'village' || this.workshop.held || this.body.aloft) return
    if (this.rest) this.stand()
    this.dance = this.dance === null ? 0 : (this.dance + 1) % DANCES.length
    this.hand = null
    this.sound.play('open')
    this.say(t.any(DANCES[this.dance]))
  }

  /* ---- resting ---- */
  lay(pose: Pose): void {
    if (this.now.screen !== 'village' || this.workshop.held || this.body.aloft) return
    if (this.rest?.pose === pose) return this.stand()
    this.settle(restHere(pose, this.rest ? { ...this.dry, y: this.rest.on ? 0 : this.rest.y, face: this.rest.face } : this.body))
  }
  private settle(rest: Rest): void {
    if (!this.rest) this.dry = { x: this.body.x, z: this.body.z }
    this.rest = rest
    this.dance = null
    this.hand = null
    this.sound.play('rest')
    this.show({ panel: null })
  }
  private stand(): void {
    if (!this.rest) return
    // Back to where they got on from, which was certainly somewhere to stand.
    if (this.rest.on) Object.assign(this.body, { ...this.dry, y: Math.max(0, this.body.y) })
    this.rest = null
    this.show()
  }

  /* ---- talking ---- */
  private talk(who: Who): void {
    this.sound.play('talk')
    this.dance = null
    // A visitor has nothing in their pockets here to hand over.
    const wish = this.visits.away ? null : wishOf(this.village, who)
    const { say, answers } = this.chatter.next(who, { village: this.village, night: nightAt(Date.now()), visiting: this.place === `at:${who}`, glowing: this.glow.until > Date.now() })
    // Whoever is spoken to is looked at.
    const near = this.people.find((one) => one.who === who)
    if (near && this.place === 'out') this.body.face = Math.atan2(near.x - this.body.x, near.z - this.body.z)
    this.show({ panel: 'talk', talk: { who, line: say, answers, wish, granted: wish !== null && granted(this.village, wish) } })
  }
  /** Says one of the things there are to say, and hears what comes back. */
  answer(index: number): void {
    const { talk } = this.now
    const answer = talk?.answers[index]
    if (!talk || !answer) return
    this.sound.play('talk')
    this.show({ talk: { ...talk, line: answer[1], answers: [] } })
  }
  /** Another round, for whoever has not had enough. */
  more(): void {
    if (this.now.talk) this.talk(this.now.talk.who)
  }
  grant(): void {
    const { talk } = this.now
    if (!talk) return
    const wish = grant(this.village, talk.who)
    if (!wish) return this.sound.play('no')
    this.empty()
    this.sound.play('coin')
    this.theatre?.motes.throw(this.body.x, this.body.y + 1, this.body.z, '#ff71ce', 40, 2.4)
    const { thanks } = voiceOf(talk.who)
    this.show({ talk: { ...talk, line: thanks[(this.village.granted[talk.who] ?? 0) % thanks.length], answers: [], wish: null, granted: false } })
    this.changed()
    this.say(wish.gift ? t('+{n} bits and a {gift}', { n: wish.bits, gift: nameOf(wish.gift) }) : t('+{n} bits', { n: wish.bits }))
  }

  /* ---- the Shape Lab ---- */
  makeShape(kind: ShapeKind): void {
    this.stand()
    this.workshop.make(kind, this.place, this.body, this.solids)
  }
  letGo(): void {
    if (!this.workshop.held) return
    this.workshop.drop()
    this.sound.play('close')
    this.changed()
  }

  /* ---- every frame ---- */
  private frame = (dt: number): Frame | null => {
    const { village } = this
    if (this.stale) {
      this.solids = solidsIn(village, this.place)
      this.stale = false
    }
    const now = Date.now()
    if (this.now.screen !== 'village') return this.posing(now)
    this.haze.update(now)
    this.stash.update(now)
    this.duels.update(dt)
    const [weed, lsd] = [this.haze.much('weed', now), this.haze.much('lsd', now)]
    this.sound.woozy(Math.max(weed * 0.5, lsd))
    this.sound.room(this.place !== 'club' ? null : village.club.on ? village.club.track : 'dark')
    if (this.workshop.held) {
      this.want.jump = false
      this.workshop.steer(this.want.x, this.want.z, dt)
    } else if (this.now.bout) this.want.jump = false
    else this.step(dt)
    if (!this.visits.away) this.mail.update(dt)
    live(village, this.people, this.place === 'out' ? this.solids : solidsIn(village, 'out'), { x: this.body.x, z: this.body.z, rest: this.rest, place: this.place }, dt, Math.random)

    const deeds = this.workshop.held || (this.now.panel !== null && this.now.panel !== 'lab') ? [] : deedsAt(this.standing()).slice(0, 3)
    const key = deeds.map((one) => `${one.does}${one.label}${'x' in one ? `${one.x},${one.z}` : ''}${'plant' in one ? one.plant.id : ''}${'thing' in one ? one.thing.id : ''}${'who' in one ? one.who : ''}${'shape' in one ? one.shape.id : ''}${'rest' in one ? `${one.rest.on?.id}.${one.rest.on?.spot}` : ''}`).join()
    if (key !== this.key) {
      this.key = key
      this.show({ deeds })
    }
    this.sinceSave += dt
    if (this.unsaved) this.unsaved += dt
    if (this.unsaved > 2.5 || this.sinceSave > 30) {
      // Things grow without anybody doing anything, so the signal is looked at here too.
      if (tune(village, now)) this.changed()
      this.show({ lively: liveliness(village, now) })
      this.save()
    }
    const picture = this.picture(now, deeds)
    this.visits.update(dt, { place: this.place, ...picture.me, pose: POSES.find((one) => one === picture.move) ?? 'idle', dance: this.dance ?? 0 })
    return picture
  }

  private step(dt: number): void {
    const { body, village, want, theatre, sound } = this
    const push = Math.min(1, Math.hypot(want.x, want.z))
    if (this.rest) {
      want.jump = false
      if (push > 0.35 && this.now.panel === null) this.stand()
      else return
    }
    const busy = this.now.panel !== null && this.now.panel !== 'lab'
    if (push > 0.35 && !busy) this.dance = null
    const fast = (this.glow.until > Date.now() ? 1.35 : 1) * (1 - this.haze.much('weed', Date.now()) * 0.25)
    const go = busy ? 0 : PACE * fast
    const news = walk(village, this.place, this.solids, body, want.x * go, want.z * go, dt, want.jump && !busy)
    want.jump = false
    if (news === 'jump') sound.play('jump')
    if (news === 'again') {
      sound.play('again')
      theatre?.sparks.shock({ x: body.x, y: body.y + 0.05, z: body.z }, '#8ff3ff', 1.1, 0, true)
      theatre?.motes.throw(body.x, body.y, body.z, '#ffb8ea', 14, 1.6)
    }
    if (news === 'land') sound.play('land')
    if (news === 'splash') {
      sound.play('splash')
      theatre?.motes.throw(body.x, 0, body.z, '#c9fbff', 50, 3.2)
      Object.assign(body, { ...this.dry, y: 0, rise: 0, aloft: false })
      this.say(t('The sea has returned you. It was very polite about it.'))
      return
    }
    if (!body.aloft && this.place === 'out' && body.y < 0.1 && !['sea', 'pool'].includes(groundAt(village.seed, body.x, body.z))) this.dry = { x: body.x, z: body.z }
    if (push > 0.1 && !body.aloft && !busy) {
      this.stride += dt * push * fast
      if (this.stride > 0.29) {
        this.stride = 0
        sound.play('step')
        if (fast > 1) theatre?.motes.throw(body.x, body.y + 0.2, body.z, this.glow.colour, 3, 0.5, 0.5)
      }
    }
    if (this.place === 'out') this.hum()
    const way = doorway(village, this.place, body, want.z)
    if (way && !busy) this.through(way)
  }

  /** Flowers sing when somebody comes by, once each time. */
  private hum(): void {
    for (const one of this.village.plants) {
      const { tree, note, colour } = PLANTS[one.kind]
      if (tree) continue
      const near = Math.hypot(one.x - this.body.x, one.z - this.body.z) < 0.85
      if (!near) this.hummed.delete(one.id)
      else if (!this.hummed.has(one.id)) {
        this.hummed.add(one.id)
        if (!ripe(one, Date.now())) continue
        this.sound.hum(note)
        this.theatre?.motes.throw(one.x, 0.7, one.z, colour, 5, 0.7, -0.4, 0.9)
      }
    }
  }
  private through(to: Place): void {
    Object.assign(this.body, arrive(this.village, this.place, to), { rise: 0, aloft: false })
    this.place = to
    this.dry = { x: this.body.x, z: this.body.z }
    this.hand = null
    this.workshop.drop()
    this.stale = true
    this.solids = solidsIn(this.village, to)
    this.sound.play('door')
    this.theatre?.lens.rip()
    this.show({ panel: null })
    if (to === 'club' && !this.village.club.on) this.say(t('Somebody has left the lights off. The switch is by the booth.'))
    this.save()
  }

  private picture(now: number, deeds: readonly Deed[]): Frame {
    const { village, body, place, rest } = this
    const { held } = this.workshop
    const push = Math.hypot(this.want.x, this.want.z)
    const busy = this.now.panel !== null && this.now.panel !== 'lab'
    const glowing = this.glow.until > now
    const haze = { weed: this.haze.much('weed', now), lsd: this.haze.much('lsd', now) }
    // Whoever has had something wears it: a green edge, or every colour in turn.
    const aura = haze.lsd > 0.2 ? `hsl(${Math.round((now / 22) % 360)} 90% 60%)` : haze.weed > 0.2 ? TREATS.weed.colour : glowing ? this.glow.colour : null
    const duel = this.duels.pose()
    const { ring } = this.duels
    const move: Move = duel ? (duel.over === 'won' ? 'cheer' : duel.over === 'lost' ? 'floor' : 'idle') : rest ? (rest.pose === 'lie' ? 'lie' : rest.on ? 'chair' : 'floor') : body.aloft ? 'air' : this.dance !== null ? 'dance' : push > 0.1 && !busy && !held ? (push > 0.75 ? 'run' : 'walk') : 'idle'
    const me = duel ? duel.me : rest ? (rest.pose === 'sit' && rest.on ? perch(rest) : rest) : body
    const target = deeds.find((one) => 'plant' in one || one.does === 'plant')
    const spot = target && ('plant' in target ? target.plant : target.does === 'plant' ? target : null)
    const inside = place !== 'out'
    const wide = roomOf(village, place).w
    // Everybody looks up.
    const show = this.stash.rockets.some((one) => one.place === place && Math.hypot(one.x - me.x, one.z - me.z) < 16)
    const aim = duel && ring
      ? // From the side, and low enough in the picture to stand clear of the cards.
        { x: ring.x, y: ring.y + 0.25, z: ring.z, reach: 6.1, tilt: 0.3, wide: 3.7 }
      : held
      ? this.workshop.aim()
      : inside
        ? { x: me.x * (0.4 + wide * 0.03), y: 0.7, z: me.z * (0.3 + wide * 0.03), reach: 7.6 + wide * 0.52, tilt: 0.62 }
        : rest
          ? { x: me.x, y: me.y + 1.15, z: me.z, reach: 6.2, tilt: 0.17 }
          : this.now.panel === 'talk'
            ? // Low in the picture is where the words are.
              { x: me.x, y: me.y - 0.3, z: me.z - 0.4, reach: 7, tilt: 0.3 }
            : show
              ? { x: me.x, y: me.y + 2.1, z: me.z - 1.5, reach: 12, tilt: 0.24 }
              : over(me)
    return {
      village, wear: this.visits.me, place, dance: this.dance ?? 0, guests: [...this.visits.gate.guests.values()], said: this.now.said && this.now.said.until > now ? this.now.said.text : null, me, move, pace: Math.max(0.6, push) * (glowing ? 1.35 : 1), glow: aura, haze, rockets: this.stash.rockets.filter((one) => one.place === place), people: this.people, duel: duel && ring ? { who: duel.who, guest: duel.guest, ring, them: duel.them, move: duel.over === 'lost' ? 'cheer' : duel.over === 'won' ? 'floor' : 'idle' } : null, ghost: ghostOf(this.standing()),
      mark: spot ? { x: spot.x, y: 0, z: spot.z } : null, held: this.workshop.parts, aim, bars: village.peak, now,
    }
  }

  /** On the cover: sat on the pier with the village and the sun behind. */
  private posing(now: number): Frame {
    const { village } = this
    const sway = Math.sin(now / 5200)
    return {
      village, wear: village.me, dance: 0, guests: [], said: null, place: 'out', me: { x: 0.9, y: 0, z: 14.4, face: 0.12 + sway * 0.1 }, move: 'floor', pace: 1, glow: null, haze: { weed: 0, lsd: 0 }, rockets: [], people: this.people, duel: null, ghost: null, mark: null, held: [],
      aim: { x: 0.75 + sway * 0.2, y: 1.25, z: 14.4, reach: 5.6, tilt: 0.13 }, bars: village.peak, now, tape: this.now.screen === 'loading' ? undefined : 0.3 + sway * 0.04,
    }
  }
}
