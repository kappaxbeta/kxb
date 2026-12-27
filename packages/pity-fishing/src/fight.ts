import type { Fish } from './fish'
import { notice, temper } from './night'
import { softness } from './pity'
import type { Random } from './random'
import { SPECIES } from './species'

/**
 * A fish on the line, and the one number that matters: how tight it is.
 *
 * Hold and the fish comes up, and the line tightens towards wherever this
 * fish's weight leaves it. When the fish runs, a held line goes on tightening
 * until it snaps, so you let go and let it take some back. Let go for too long
 * while it is calm and the line hangs loose, and it simply swims off the hook.
 *
 * Every run is announced (`warn`) a moment before it starts. That moment is
 * the game: with it, a snapped line is your fault.
 */
export type Mood = 'calm' | 'warn' | 'run'

export interface Fight {
  fish: Fish
  /** 0 hangs loose, 1 is a snapped line. */
  tension: number
  mood: Mood
  /** Seconds left in this mood. */
  timer: number
  /** How long the line has been hanging loose. */
  slack: number
}

/** Loose for this long and it is gone. */
export const SLIP = 1.1
const LOOSE = 0.03
/** What an unheld line settles at during a run: the fish itself keeps it taut. */
const TAUT = 0.28

export function newFight(fish: Fish, rng: Random): Fight {
  const { calm } = SPECIES[fish.kind]
  return { fish, tension: 0.3, mood: 'calm', timer: calm === Infinity ? Infinity : 0.7 + rng() * 0.6, slack: 0 }
}

const towards = (from: number, to: number, step: number) =>
  from < to ? Math.min(to, from + step) : Math.max(to, from - step)

/** How hard this one pulls tonight, given how sorry it is for you. */
export const pullOf = (fight: Fight, night: number, pity: number) =>
  SPECIES[fight.fish.kind].strength * temper(night) * softness(pity, night)

export type FightTurn = 'warn' | 'run' | 'calm' | 'snap' | 'slip' | null

/** One step of it. Says what changed, if something did. */
export function wrestle(fight: Fight, held: boolean, night: number, pity: number, rng: Random, dt: number): FightTurn {
  const kind = SPECIES[fight.fish.kind]
  const pull = pullOf(fight, night, pity)
  const running = fight.mood === 'run'

  if (held) {
    if (running) fight.tension += (0.5 + 0.95 * pull) * dt
    else fight.tension = towards(fight.tension, Math.min(0.84, 0.36 + 0.34 * pull), 0.6 * dt)
  } else {
    fight.tension = running ? towards(fight.tension, TAUT, 0.9 * dt) : Math.max(0, fight.tension - 0.62 * dt)
  }
  if (fight.tension >= 1) return 'snap'

  fight.slack = fight.tension <= LOOSE ? fight.slack + dt : 0
  if (fight.slack > SLIP) return 'slip'

  fight.timer -= dt
  if (fight.timer > 0) return null
  if (fight.mood === 'calm') {
    fight.mood = 'warn'
    fight.timer = notice(night)
  } else if (fight.mood === 'warn') {
    fight.mood = 'run'
    fight.timer = kind.run * (0.75 + 0.5 * rng())
  } else {
    fight.mood = 'calm'
    fight.timer = kind.calm * (0.7 + 0.6 * rng())
  }
  return fight.mood
}

/** Units a second it moves up the line (negative) or away with it (positive). */
export function travel(fight: Fight, held: boolean): number {
  const kind = SPECIES[fight.fish.kind]
  if (fight.mood === 'run') return held ? -12 : 26 + kind.speed * 0.5
  if (held) return -112 * (1 - 0.55 * kind.weight)
  return 7
}
