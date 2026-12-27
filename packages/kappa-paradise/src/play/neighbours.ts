import { castOf, freed, furnishingOf, hits, landOf, middleOf, moved, solidAt, sortOf, type Neighbour, type Village } from '../village'
import type { Villager } from '../scene'

/**
 * The neighbours, while somebody is watching.
 *
 * Not in the village and not saved: where the turtle happened to be standing
 * is nothing anybody would miss. Each visit they start at their own door and
 * potter - a few steps, a pause, and now and then a sit on whatever you have
 * put out, which is most of the reason to put a bench anywhere.
 */
const STROLL = 1.3
/** How close is close enough to talk. Further than arm's length: the stall keeper has a counter to stand behind. */
const NEAR = 2

interface Wanderer extends Villager {
  who: Neighbour
  home: { x: number; z: number }
  goal: { x: number; z: number; seat?: number } | null
  wait: number
  stuck: number
  /** The thing they are sitting on. */
  on: number | null
  /** Whether they have waved at you since you last walked off. */
  greeted: boolean
  /** Which of their lines is next. */
  line: number
}

export class Neighbours {
  private all: Wanderer[] = []
  private key = ''

  /** Makes sure the right three are here: a new village, or a new you, is a new cast. */
  private cast(village: Village): void {
    const key = `${village.seed}:${village.me.kind}:${village.me.colour}`
    if (key === this.key) return
    this.key = key
    const land = landOf(village.seed)
    this.all = castOf(village.me).map((who) => {
      const plot = land.plots.find((one) => one.id === who.id)
      const home = plot ? { x: plot.door.x + 0.5, z: plot.door.z + 1.5 } : { x: land.counter.x, z: land.counter.z }
      return { id: who.id, who, kind: who.kind, colour: who.colour, place: 'village', ...home, home, face: 0, pose: 'up', seated: false, high: 0, going: 0, talking: false, goal: null, wait: 1 + Math.random() * 3, stuck: 0, on: null, greeted: false, line: 0 }
    })
  }

  list(village: Village): readonly Wanderer[] {
    this.cast(village)
    return this.all
  }

  /** Whoever you are standing in front of and looking at. */
  facing(village: Village): Wanderer | null {
    const { me } = village
    if (me.place !== 'village' || me.pose !== 'up') return null
    let best: Wanderer | null = null
    let near = NEAR
    for (const one of this.list(village)) {
      const [dx, dz] = [one.x - me.x, one.z - me.z]
      const far = Math.hypot(dx, dz)
      if (far >= near || dx * Math.sin(me.face) + dz * Math.cos(me.face) < far * 0.45) continue
      near = far
      best = one
    }
    return best
  }

  /** The next thing they have to say. */
  say(one: Wanderer): string {
    const line = one.who.lines[one.line % one.who.lines.length]
    one.line += 1
    return line
  }

  update(village: Village, seconds: number, talkingTo: string | null): void {
    const { me } = village
    for (const one of this.list(village)) {
      one.does = undefined
      one.talking = talkingTo === one.id
      const [dx, dz] = [me.x - one.x, me.z - one.z]
      const close = me.place === 'village' && Math.hypot(dx, dz) < 2.3
      if (!close) one.greeted = false

      // Sat on something of yours: there until they are done, or until it is gone or you want it.
      if (one.on !== null) {
        const seat = village.things.find((thing) => thing.id === one.on)
        one.wait -= seconds
        if (!seat || one.wait <= 0 || me.on === one.on) this.rise(village, one)
        continue
      }
      // Something may have been put down where they stand. Out of it, before anything else.
      Object.assign(one, freed(village, 'village', one))
      // You are dancing, and they are near enough to hear it: so are they, until you stop.
      const party = me.pose === 'dance' && me.place === 'village' && Math.hypot(dx, dz) < 5
      if (party !== (one.pose === 'dance')) one.pose = party ? 'dance' : 'up'
      if (party) {
        one.going = 0
        one.goal = null
        one.face = Math.atan2(dx, dz)
        continue
      }
      if (one.talking || (close && one.who.id !== 'stall')) {
        // Stops for you, turns to you, and waves the first time.
        one.going = 0
        one.face = Math.atan2(dx, dz)
        if (!one.greeted && !one.talking) {
          one.greeted = true
          one.does = 'wave'
        }
        continue
      }
      if (one.who.id === 'stall') {
        one.face = close ? Math.atan2(dx, dz) : 0
        continue
      }
      if (one.wait > 0) {
        one.wait -= seconds
        one.going = 0
        continue
      }
      if (!one.goal) one.goal = this.choose(village, one)
      const [gx, gz] = [one.goal.x - one.x, one.goal.z - one.z]
      const far = Math.hypot(gx, gz)
      if (far < 0.15) {
        this.arrive(village, one)
        continue
      }
      const step = Math.min(far, STROLL * seconds)
      const to = moved(village, 'village', one, (gx / far) * step, (gz / far) * step)
      const went = Math.hypot(to.x - one.x, to.z - one.z)
      // Walked into something: give up on this and think of somewhere else.
      one.stuck = went < step * 0.4 ? one.stuck + seconds : 0
      one.x = to.x
      one.z = to.z
      one.face = Math.atan2(gx, gz)
      one.going = 0.4
      if (one.stuck > 0.6) {
        one.goal = null
        one.stuck = 0
        one.wait = 0.5 + Math.random()
      }
    }
  }

  private choose(village: Village, one: Wanderer): NonNullable<Wanderer['goal']> {
    // A seat near home, one time in three, if you have put one out and nobody is on it.
    if (Math.random() < 0.34) {
      const seats = village.things.filter((thing) => {
        if (thing.place !== 'village' || furnishingOf(sortOf(thing.item))?.use !== 'seat') return false
        const at = middleOf(thing)
        return Math.hypot(at.x - one.home.x, at.z - one.home.z) < 12 && village.me.on !== thing.id && !this.all.some((other) => other.on === thing.id)
      })
      const seat = seats[Math.floor(Math.random() * seats.length)]
      if (seat) {
        // The tile it faces, which is where anybody gets onto it from.
        const at = middleOf(seat)
        const front = { x: at.x + Math.sin((seat.turn * Math.PI) / 2), z: at.z + Math.cos((seat.turn * Math.PI) / 2) }
        if (!solidAt(village, 'village', Math.floor(front.x), Math.floor(front.z))) return { ...front, seat: seat.id }
      }
    }
    for (let tries = 0; tries < 12; tries += 1) {
      const turn = Math.random() * Math.PI * 2
      const reach = 1.5 + Math.random() * 5
      const [x, z] = [one.home.x + Math.cos(turn) * reach, one.home.z + Math.sin(turn) * reach]
      if (!hits(village, 'village', x, z, 0.4)) return { x, z }
    }
    return { x: one.home.x, z: one.home.z }
  }

  private arrive(village: Village, one: Wanderer): void {
    const seat = one.goal?.seat === undefined ? undefined : village.things.find((thing) => thing.id === one.goal?.seat)
    one.goal = null
    one.going = 0
    one.wait = 2 + Math.random() * 5
    if (!seat || village.me.on === seat.id) return
    const at = middleOf(seat)
    Object.assign(one, { x: at.x, z: at.z, face: (seat.turn * Math.PI) / 2, pose: 'sit', seated: true, high: furnishingOf(sortOf(seat.item))?.high ?? 0, on: seat.id, wait: 9 + Math.random() * 12 })
  }

  private rise(village: Village, one: Wanderer): void {
    // Off the front of it, or failing that back to their own door.
    const front = { x: one.x + Math.sin(one.face) * 0.95, z: one.z + Math.cos(one.face) * 0.95 }
    const to = hits(village, 'village', front.x, front.z) ? one.home : front
    Object.assign(one, { x: to.x, z: to.z, pose: 'up', seated: false, high: 0, on: null, wait: 1.5, goal: null })
  }
}
