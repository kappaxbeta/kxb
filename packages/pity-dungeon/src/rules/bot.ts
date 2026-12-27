import { act, begin, type Command } from './run'
import { ALL, distances, indexOf, same } from './grid'
import { threats, wallAt, type Run, type Soul } from './state'
import { join } from './ghosts'
import type { Thing } from './things'

/**
 * Somebody to play a few hundred runs for the tests. It looks two steps ahead,
 * likes having hearts and dislikes standing where it is lit up. `clumsy` is how
 * often it does something else instead, which is what makes it like a person.
 */
export interface Hand {
  clumsy: number
  /** Turns it thinks ahead. One is somebody in a hurry. */
  deep?: number
  random: () => number
}

const GO: Command[] = [0, 1, 2, 3].map((dir) => ({ do: 'go', dir }))
const ALL_COMMANDS: Command[] = [...GO, { do: 'wait' }]
const LIKES: Thing[] = ['tape', 'soda', 'wrap', 'straw', 'skates', 'mat', 'shades', 'card', 'cola', 'photo', 'mixtape', 'soup']

function standing(run: Run): number {
  const { at } = run.stage
  if (at === 'dead') return -1000
  if (at !== 'play') return 500 + run.you.hp * 20
  const lit = threats(run).some((spot) => same(spot, run.you)) ? 14 : 0
  const left = run.beasts.reduce((sum, one) => sum + 4 + one.hp * 5, 0)
  const far = distances(run.you, (spot) => wallAt(run, spot))
  const near = Math.min(...run.beasts.map((one) => far[indexOf(one)]))
  return run.you.hp * 20 - lit - left - near * 0.6
}

export function choose(run: Run, deep = 2): Command {
  if (run.stage.at === 'offer') {
    const { things } = run.stage
    if (things.includes('soup') && run.you.hp <= 2) return { do: 'take', thing: 'soup' }
    return { do: 'take', thing: [...things].sort((a, b) => LIKES.indexOf(a) - LIKES.indexOf(b))[0] }
  }
  let best: Command = { do: 'wait' }
  let bar = -Infinity
  for (const command of ALL_COMMANDS) {
    const value = look(run, command, deep)
    if (value > bar) {
      bar = value
      best = command
    }
  }
  return best
}

function look(run: Run, command: Command, deep: number): number {
  const { run: after, out } = act(run, command)
  if (out.length === 0) return -Infinity
  if (deep <= 1 || after.stage.at !== 'play') return standing(after)
  return Math.max(...ALL_COMMANDS.map((next) => look(after, next, deep - 1))) - 0.1
}

export function playOut(start: Run, hand: Hand): Run {
  let run = start
  for (let guard = 0; guard < 1500; guard++) {
    const { at } = run.stage
    if (at === 'dead' || at === 'out') return run
    const stumble = at === 'play' && hand.random() < hand.clumsy
    const command = stumble ? ALL_COMMANDS[Math.floor(hand.random() * ALL_COMMANDS.length)] : choose(run, hand.deep)
    run = act(run, command).run
  }
  return act(run, { do: 'give-up' }).run
}

/** One person's evening: try after try, ghosts and all, until somebody gets out or has had enough. */
export function evening(seed: number, hand: Hand, tries: number, keep = true): Run[] {
  const out: Run[] = []
  let souls: Soul[] = []
  for (let no = 1; no <= tries; no++) {
    const run = playOut(begin(seed + no * 7919, souls, no), hand)
    out.push(run)
    if (run.stage.at === 'out') return out
    if (keep && run.stage.at === 'dead') souls = join(souls, run.stage.soul)
  }
  return out
}

export const floorTiles = (run: Run) => ALL.filter((spot) => !wallAt(run, spot))
