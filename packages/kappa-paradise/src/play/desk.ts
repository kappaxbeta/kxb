import type { XpHost } from '@kxb/xp/host'
import { Theatre, type Instant, type Stance } from '../scene'
import {
  act, begin, buy, castOf, catchUp, COLOURS, dayOf, freshSeed, furnishingOf, getUp, greet, hits, hold, itemOf, offerOf, sell, settle, sortOf, step, timeOf, walk,
  type Critter, type Cue, type ItemId, type PlaceId, type Pose, type Slot, type Village,
} from '../village'
import { Keeper, writeLocal, type Where } from './keep'
import { Neighbours } from './neighbours'
import { Sound } from './sound'

/**
 * The village while it is being lived in.
 *
 * Everything that is not the rules and not a picture ends up here: the loop,
 * the stick, who you are talking to, when to save. It is not a component and
 * holds no React state, because it changes every frame and the screen only
 * needs telling when a number on it does - which is what `read` and the
 * signature at the bottom of `frame` are for.
 */
export interface Hud {
  day: number
  /** The hour and the ten minutes, as a village clock shows them. */
  clock: string
  night: boolean
  shells: number
  pockets: readonly (Slot | null)[]
  hand: number | null
  main: string | null
  other: string | null
  pose: Pose
  place: PlaceId
  talk: { name: string; text: string } | null
  shop: { name: string; text: string } | null
  toast: { text: string; id: number } | null
  /** Where the village was last saved to, and nothing until it has been. */
  kept: Where | null
  /** Goes up by one at every door, so the screen can blink. */
  doors: number
  sound: boolean
  /** Who else lives here, as a sentence. */
  neighbours: string
}

export interface Desktop {
  screen: 'cover' | 'village'
  /** Every model has arrived. */
  ready: boolean
  /** Still looking for a village left here before. */
  looking: boolean
  /** The village that was left here: who lives in it and how it stood. */
  found: { kind: Critter; colour: string; day: number; shells: number } | null
  pick: { kind: Critter; colour: string }
  hud: Hud | null
}

/** Saved this long after something changed, and this often regardless. */
const SOON = 2.5
const OFTEN = 30

export class Desk {
  private listeners = new Set<() => void>()
  private desktop: Desktop = { screen: 'cover', ready: false, looking: true, found: null, pick: { kind: 'kappa', colour: '' }, hud: null }
  private theatre: Theatre | null = null
  private village: Village
  private kept: { village: Village; at: number } | null = null
  private keeper: Keeper
  private neighbours = new Neighbours()
  private sound = new Sound()
  private stick = { x: 0, z: 0 }
  /** What happened since the last frame, for the picture. */
  private cues: Cue[] = []
  private talk: { who: string; name: string; text: string } | null = null
  private shop: { name: string; text: string } | null = null
  private toast: { text: string; id: number; left: number } | null = null
  private where: Where | null = null
  private doors = 0
  private loud = true
  private toSave = Infinity
  private sinceSave = 0
  private posedFor = 0
  private stride = 0
  private signature = ''
  private open_ = false
  private stage: HTMLElement | null = null
  private at = ''

  constructor(host: XpHost | undefined, private seed: number) {
    this.village = this.preview()
    this.keeper = new Keeper(host?.saves)
    void this.keeper.find().then((kept) => {
      this.kept = kept
      if (kept && this.desktop.screen === 'cover') this.village = kept.village
      this.set({ looking: false, found: kept ? { kind: kept.village.me.kind, colour: kept.village.me.colour, day: dayOf(kept.village), shells: kept.village.shells } : null })
    })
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

  /** The village behind the cover: nobody's yet, with whoever is being tried on standing in it. */
  private preview(): Village {
    return begin(this.seed, this.desktop.pick.kind, this.desktop.pick.colour)
  }

  /** Puts the picture in an element. Throws if this browser cannot draw one. */
  open(element: HTMLElement): () => void {
    const theatre = new Theatre(element)
    this.theatre = theatre
    this.stage = element
    this.open_ = true
    const warm = (tries: number): void => {
      Theatre.warm(this.desktop.pick).then(
        () => {
          if (!this.open_) return
          theatre.onFrame = (dt) => this.frame(dt)
          this.set({ ready: true })
        },
        // No models is no game, but it is worth trying again: a train goes into a tunnel and comes out.
        () => this.open_ && tries > 0 && window.setTimeout(() => warm(tries - 1), 2500),
      )
    }
    warm(4)
    return () => {
      this.open_ = false
      theatre.dispose()
      this.theatre = null
      this.stage = null
    }
  }

  // --- the cover -----------------------------------------------------------

  choose(kind: Critter, colour: string): void {
    if (!COLOURS[kind].includes(colour)) colour = ''
    this.sound.wake()
    this.sound.tap()
    this.set({ pick: { kind, colour } })
    if (this.desktop.screen === 'cover' && this.village !== this.kept?.village) Object.assign(this.village.me, { kind, colour })
  }

  /** Shows the cover's village as a new one would be, for somebody who has one already and is thinking about another. */
  consider(fresh: boolean): void {
    if (this.desktop.screen !== 'cover') return
    this.village = fresh || !this.kept ? this.preview() : this.kept.village
  }

  /** A new village, with whoever was chosen. Whatever was kept here before is written over. */
  moveIn(): void {
    this.seed = this.kept ? freshSeed() : this.seed
    this.village = begin(this.seed, this.desktop.pick.kind, this.desktop.pick.colour)
    this.enter()
    this.say(`Welcome to Kappa Paradise.`)
  }

  /** Back into the village that was left, with the garden caught up on the time away. */
  comeBack(): void {
    if (!this.kept) return
    this.village = this.kept.village
    catchUp(this.village, (Date.now() - this.kept.at) / 1000)
    this.enter()
  }

  private enter(): void {
    this.sound.wake()
    this.sound.play({ type: 'door', into: 'home' })
    this.kept = null
    this.toSave = SOON
    this.signature = ''
    this.set({ screen: 'village' })
  }

  // --- the hands -----------------------------------------------------------

  walk = (x: number, z: number): void => {
    this.stick = { x, z }
  }

  touched = (): void => this.sound.wake()

  /** The big button: whatever the tile in front of you offers, or the next thing somebody has to say. */
  act = (): void => {
    if (this.desktop.screen !== 'village') return
    if (this.shop) return
    if (this.talk) return this.hush()
    const neighbour = this.neighbours.facing(this.village)
    if (neighbour) {
      this.sound.talk()
      if (neighbour.who.id === 'stall') {
        this.shop = { name: neighbour.who.name, text: this.neighbours.say(neighbour) }
        return
      }
      const gift = greet(this.village, neighbour.who.id).find((cue) => cue.type === 'gift')
      if (gift?.type === 'gift') {
        this.happened([gift])
        this.talk = { who: neighbour.id, name: neighbour.who.name, text: `Here, for your garden: ${itemOf(gift.item)?.name.toLowerCase() ?? 'something'}. I had one going spare.` }
      } else this.talk = { who: neighbour.id, name: neighbour.who.name, text: this.neighbours.say(neighbour) }
      return
    }
    this.happened(act(this.village))
  }

  /** The small button: pick up what the big one would have sat on. */
  other = (): void => {
    if (this.desktop.screen !== 'village' || this.shop || this.talk) return
    if (offerOf(this.village).other) this.happened(act(this.village, 'take'))
  }

  pose = (pose: 'sit' | 'lie' | 'dance'): void => {
    if (this.desktop.screen !== 'village' || this.shop || this.talk) return
    this.happened(settle(this.village, pose))
  }

  hold = (index: number): void => {
    if (this.desktop.screen !== 'village') return
    hold(this.village, index)
    this.sound.tap()
  }

  /** Away with whatever is open: a shop, something said. */
  hush = (): void => {
    if (this.shop || this.talk) this.sound.tap()
    this.shop = null
    this.talk = null
  }

  buy = (item: ItemId): void => this.happened(buy(this.village, item))
  sell = (index: number, count: number): void => this.happened(sell(this.village, index, count))

  setSound(on: boolean): void {
    this.loud = on
    this.sound.wake()
    this.sound.set(on)
  }

  private say(text: string): void {
    this.toast = { text, id: (this.toast?.id ?? 0) + 1, left: 2.6 }
  }

  /** Something was done: tell the picture, make the noise, say what needs saying, and save soon. */
  private happened(cues: Cue[]): void {
    for (const cue of cues) {
      this.sound.play(cue)
      if (cue.type === 'no') this.say(cue.why)
      else if (cue.type === 'shook') this.say(`+${cue.fruit} ${itemOf(`fruit:${sortOf(this.village.plants.find((plant) => plant.id === cue.id)?.item ?? '')}`)?.name ?? 'fruit'}`)
      else if (cue.type === 'gift') this.say(`+1 ${itemOf(cue.item)?.name ?? ''}`)
      else if (cue.type === 'door') this.doors += 1
      if (cue.type === 'pose') this.posedFor = 0
      if (cue.type !== 'no') this.toSave = Math.min(this.toSave, SOON)
    }
    this.cues.push(...cues)
  }

  // --- the loop ------------------------------------------------------------

  private frame(dt: number): Instant {
    const village = this.village
    const { me } = village
    const playing = this.desktop.screen === 'village'
    const busy = !!this.shop || !!this.talk
    let going = 0

    if (playing) {
      const push = Math.hypot(this.stick.x, this.stick.z)
      this.posedFor += dt
      if (!busy && push > 0.05) {
        // The stick gets you up, but not in the same breath as the button that sat you down.
        if (me.pose !== 'up' && push > 0.5 && this.posedFor > 0.35) this.happened(getUp(village))
        if (me.pose === 'up') {
          const before = { x: me.x, z: me.z }
          this.happened(walk(village, this.stick.x, this.stick.z, dt))
          this.aside(village)
          going = Math.min(1, Math.hypot(me.x - before.x, me.z - before.z) / (dt * 3.4 + 1e-6))
          this.stride += going * dt
          if (this.stride > 0.34) {
            this.stride = 0
            this.sound.step()
          }
        }
      }
      step(village, dt)
      this.save(dt)
      // Where you are, on the element itself: for a script that has to find its way round a village
      // (scripts/visit.mjs), and written past React because it changes with every step.
      const at = `${me.x.toFixed(1)},${me.z.toFixed(1)}`
      if (at !== this.at) this.stage?.setAttribute('data-at', (this.at = at))
    }
    this.neighbours.update(village, dt, this.talk?.who ?? (this.shop ? 'stall' : null))
    if (playing && me.pose === 'dance') this.sound.groove(dt)
    else this.sound.hum(dt, timeOf(village) < 0.25 || timeOf(village) > 0.82 ? 1 : 0)
    if (this.toast && (this.toast.left -= dt) <= 0) this.toast = null

    const offer = playing && !busy ? offerOf(village) : null
    const neighbour = offer ? this.neighbours.facing(village) : null
    const on = me.on === null ? undefined : village.things.find((thing) => thing.id === me.on)
    const stance: Stance = { kind: me.kind, colour: me.colour, x: me.x, z: me.z, face: me.face, pose: me.pose, seated: !!on, high: (on && furnishingOf(sortOf(on.item))?.high) || 0, going, talking: false }
    if (playing) this.show(offer, neighbour ? (neighbour.who.id === 'stall' ? 'Shop' : 'Talk') : null)

    const cues = this.cues
    this.cues = []
    return { village, me: stance, others: this.neighbours.list(village), offer, cues, posing: !playing }
  }

  /** Nobody walks through a neighbour: you are moved off them, if there is anywhere to be moved to. */
  private aside(village: Village): void {
    const { me } = village
    if (me.place !== 'village') return
    for (const one of this.neighbours.list(village)) {
      const [dx, dz] = [me.x - one.x, me.z - one.z]
      const far = Math.hypot(dx, dz)
      if (far >= 0.62 || far < 0.001) continue
      const [x, z] = [one.x + (dx / far) * 0.62, one.z + (dz / far) * 0.62]
      if (!hits(village, 'village', x, z)) Object.assign(me, { x, z })
    }
  }

  private save(dt: number): void {
    this.toSave -= dt
    this.sinceSave += dt
    if (this.toSave > 0 && this.sinceSave < OFTEN) return
    this.toSave = Infinity
    this.sinceSave = 0
    void this.keeper.write(this.village, Date.now()).then((where) => {
      if (where !== this.where && where === 'browser' && this.where === 'account') this.say('Could not reach your account. Saved in this browser.')
      this.where = where
    })
  }

  /** Tells the screen, when something on it would read differently. */
  private show(offer: ReturnType<typeof offerOf> | null, greeting: string | null): void {
    const village = this.village
    const time = timeOf(village) * 24
    const clock = `${Math.floor(time)}:${String(Math.floor(((time % 1) * 60) / 10) * 10).padStart(2, '0')}`
    const hud: Hud = {
      day: dayOf(village),
      clock,
      night: time < 6 || time >= 20,
      shells: village.shells,
      pockets: village.pockets,
      hand: village.hand,
      main: this.talk ? 'Next' : (greeting ?? offer?.main?.label ?? null),
      other: greeting ? null : (offer?.other?.label ?? null),
      pose: village.me.pose,
      place: village.me.place,
      talk: this.talk ? { name: this.talk.name, text: this.talk.text } : null,
      shop: this.shop,
      toast: this.toast ? { text: this.toast.text, id: this.toast.id } : null,
      kept: this.where,
      doors: this.doors,
      sound: this.loud,
      neighbours: this.whoElse(),
    }
    const signature = JSON.stringify(hud)
    if (signature === this.signature) return
    this.signature = signature
    // A copy of the pockets: the village's own change in place, and the screen compares by identity.
    this.set({ hud: { ...hud, pockets: village.pockets.map((slot) => (slot ? { ...slot } : null)) } })
  }

  private whoElse(): string {
    const cast = castOf(this.village.me)
    const [keeper, ...others] = cast
    return `${others.map((one) => one.name).join(' and ')} live next door. ${keeper.name} keeps the stall.`
  }

  /** The page is going. Whatever else happens, the village is in this browser before it does. */
  leave(): void {
    if (this.desktop.screen !== 'village') return
    writeLocal(this.village, Date.now())
    void this.keeper.write(this.village, Date.now())
  }

  close(): void {
    this.leave()
    this.sound.close()
  }
}
