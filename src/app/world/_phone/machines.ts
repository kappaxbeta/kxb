import {
  dashConnects,
  DASH_DAMAGE_MAX,
  DASH_DAMAGE_MIN,
  kickConnects,
} from '@/app/world/lounge/_sim/combat'
import { EYE_HEIGHT } from '@/app/world/lounge/_sim/physics'
import { BOB_HEIGHT, BOB_RATE, firing, NEAR, TOUCH } from '@/app/world/lounge/_sim/thing-actions'
import {
  type Alive,
  type Body,
  hurtsIt,
  KICK_PRICE,
  type Life,
  type Signal,
  stepRoom,
} from '@/app/world/lounge/_sim/thing-life'
import type { ThingAction } from '@/domain/thingiverse/blueprint'
import type { CraftSpec } from '@/domain/thingiverse/craft'
import type { FightSpec } from '@/domain/thingiverse/fight'
import { apply, type Claim, drift, type Pulse, stale, type Watched } from '@/domain/thingiverse/live'
import { type MotionSpec, offsetAt } from '@/domain/thingiverse/motion'
import { stateNamed, type States } from '@/domain/thingiverse/states'
import { playing, type Timeline, WHOLE } from '@/domain/thingiverse/timeline'

/**
 * What the things in a room are doing, for the phone's page: `useThingLife` and
 * the acting half of `<ThingModel>`, without React and without a scene. It says
 * what each thing looks like this frame; the page draws it.
 *
 * ---------------------------------------------------------------------------
 * A phone never drives
 * ---------------------------------------------------------------------------
 * On the web one elected client steps every machine and the rest watch. A phone
 * is not in that election: it is locked, backgrounded and on a train, and a room
 * whose burgers stop because somebody's screen went dark is worse than one
 * without that phone. So while any desktop is here the phone watches it, and
 * asks it for things with the same claims a desktop sends.
 *
 * With no desktop here, every phone steps its own copy - and hears every claim
 * the others make, so a lamp one of them switches on is on for all of them.
 */

interface Point {
  x: number
  y: number
  z: number
}

/** `WorldThing.live`, as `lib/mobile/thing-wire.ts` writes it. */
interface Spec {
  actions?: readonly ThingAction[]
  timeline?: Timeline
  motion?: MotionSpec
  states?: States
  fight?: FightSpec
  craft?: CraftSpec
  reach?: number
  wires?: readonly string[]
  fuse?: boolean
}

export interface PhoneThing extends Point {
  id: string
  live?: Spec
}

/** One thing, this frame. */
export interface Doing {
  hidden: boolean
  /** Its machine's state, for the model that state wears. */
  state?: string
  spin: boolean
  /** How far off its cell it has moved: a lift's travel, and the bob. */
  shift: Point
  /** Clips to keep going while this is so, and ones to play through once. */
  hold: string[]
  once: string[]
}

export interface Machines {
  set: (things: readonly PhoneThing[], fighting: boolean) => void
  /** The desktops here, by connection. Any at all, and they drive. */
  room: (desktops: readonly string[]) => void
  hear: (pulse: Pulse) => void
  /** Somebody else asked something of a thing. */
  claimed: (claim: Claim) => void
  /** Can this be pressed? */
  works: (id: string) => boolean
  /** Press it. What to tell the room. */
  use: (id: string) => Claim
  /** Light every rocket. */
  light: () => Claim[]
  /** A dash that went from here to there, or a kick from here that way. */
  dash: (from: Point, to: Point, struck: Record<string, boolean>) => Claim[]
  kick: (from: Point, facing: { x: number; z: number }) => Claim[]
  /** `me` and `others` at eye height, as every body on the wire is. */
  step: (delta: number, me: Point, others: readonly Body[]) => void
  doing: (id: string) => Doing | undefined
}

/** What one thing remembers between frames that is only ever about this screen. */
interface Acting {
  latched: boolean
  running: boolean
  clock: number
  gone: boolean
}

export function createMachines(conn: string): Machines {
  let things: readonly PhoneThing[] = []
  let alive: Alive[] = []
  let desktops: readonly string[] = []

  const lives = new Map<string, Life>()
  const watched = new Map<string, Watched>()
  const acting = new Map<string, Acting>()
  const now = new Map<string, Doing>()
  let claims: Claim[] = []
  let said: Signal[] = []
  let clock = 0

  /** Ours goes in the queue here too, for the room with nobody else to step it. */
  const ask = (claim: Claim): Claim => {
    claims.push(claim)
    return claim
  }

  const lifeOf = (id: string): { state?: string; phase: number } => {
    if (desktops.length > 0) {
      const heard = watched.get(id)
      return { state: heard?.state, phase: heard?.phase ?? 0 }
    }
    const life = lives.get(id)
    return { state: life?.standing?.state, phase: life?.phase ?? 0 }
  }

  const act = (thing: PhoneThing, spec: Spec, delta: number, me: Point): Doing => {
    const { state, phase } = lifeOf(thing.id)
    const shift = spec.motion ? { ...offsetAt(spec.motion, phase) } : { x: 0, y: 0, z: 0 }
    const distance = Math.hypot(
      thing.x + 0.5 + shift.x - me.x,
      thing.y + shift.y - (me.y - EYE_HEIGHT),
      thing.z + 0.5 + shift.z - me.z,
    )

    const mine = acting.get(thing.id) ?? { latched: false, running: false, clock: 0, gone: false }
    acting.set(thing.id, mine)

    const fired = firing(spec.actions ?? [], distance, mine.latched)
    mine.latched = fired.latched
    const active = new Set<string>(fired.active)
    const once: string[] = []

    const { timeline } = spec
    if (timeline) {
      const gate =
        timeline.when === 'always' ||
        (timeline.when === 'near'
          ? distance <= NEAR
          : distance <= TOUCH || (mine.running && distance <= NEAR))
      if (gate && !mine.running) mine.clock = 0
      mine.running = gate
      if (gate) {
        const before = mine.clock
        mine.clock += delta
        const cues = playing(timeline, before, mine.clock)
        const whole = cues.holds.get(WHOLE)
        if (whole) active.add(whole)
        for (const cue of cues.fires) {
          if (cue.part !== undefined) continue
          if (cue.deed === 'vanish') mine.gone = true
          if (cue.deed === 'play' && cue.value) once.push(cue.value)
        }
        if (cues.done) mine.running = false
      }
    }

    if (active.has('bob')) shift.y += Math.sin(clock * BOB_RATE) * BOB_HEIGHT

    return {
      hidden:
        active.has('vanish') ||
        mine.gone ||
        Boolean(spec.states && state && stateNamed(spec.states, state)?.hidden),
      state,
      spin: active.has('spin'),
      shift,
      hold: active.has('play')
        ? (spec.actions ?? []).flatMap((one) => (one.deed === 'play' && one.value ? [one.value] : []))
        : [],
      once,
    }
  }

  return {
    set(list, fighting) {
      things = list.filter((thing) => thing.live)
      alive = things.flatMap(({ live, ...at }) => {
        if (!live || !(live.states || live.fight || live.craft || live.motion)) return []
        return [
          {
            id: at.id,
            at: { x: at.x, y: at.y, z: at.z },
            states: live.states,
            fight: fighting ? live.fight : undefined,
            craft: live.craft,
            motion: live.motion,
            reach: live.reach,
            wires: live.wires,
          },
        ]
      })
      const here = new Set(things.map((thing) => thing.id))
      for (const kept of [lives, watched, acting, now]) {
        for (const id of kept.keys()) if (!here.has(id)) kept.delete(id)
      }
    },
    room(next) {
      desktops = next
    },
    hear(pulse) {
      for (const one of pulse.things) watched.set(one.i, apply(one, clock))
    },
    claimed(claim) {
      claims.push(claim)
    },
    works(id) {
      const live = things.find((thing) => thing.id === id)?.live
      return Boolean(
        live?.states?.states.some((state) => state.changes.some((change) => change.when === 'use')),
      )
    },
    use: (id) => ask({ i: id, c: conn, used: true }),
    light: () =>
      things
        .filter((thing) => thing.live?.fuse)
        .map((thing) => ask({ i: thing.id, c: conn, used: true })),
    dash(from, to, struck) {
      return alive.flatMap((thing) => {
        if (struck[thing.id] || !hurtsIt(thing, 'dash') || !dashConnects(from, to, thing.at)) return []
        struck[thing.id] = true
        const hit = DASH_DAMAGE_MIN + Math.random() * (DASH_DAMAGE_MAX - DASH_DAMAGE_MIN)
        return [ask({ i: thing.id, c: conn, hit: Math.round(hit) })]
      })
    },
    kick: (from, facing) =>
      alive
        .filter((thing) => hurtsIt(thing, 'kick') && kickConnects(from, facing, thing.at))
        .map((thing) => ask({ i: thing.id, c: conn, hit: KICK_PRICE })),
    step(delta, me, others) {
      clock += delta
      if (desktops.length === 0) {
        said = stepRoom(alive, lives, [{ id: 'me', at: me }, ...others], claims, delta, said).said
        watched.clear()
      } else {
        for (const [id, was] of watched) if (!stale(was, clock)) watched.set(id, drift(was, delta))
        lives.clear()
        said = []
      }
      claims = []

      for (const thing of things) if (thing.live) now.set(thing.id, act(thing, thing.live, delta, me))
    },
    doing: (id) => now.get(id),
  }
}
