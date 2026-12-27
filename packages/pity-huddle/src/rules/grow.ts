import { roll, shuffled, type Dice } from './random'
import { huddles, together, type Room } from './room'
import { solve } from './solve'

/**
 * Rooms, and there is always another one.
 *
 * A room is grown from its number and nothing else, so number twelve is number
 * twelve for everybody and nothing has to be kept anywhere. They are thrown
 * together, played through by ./solve, and most are thrown away again: too
 * short, no way out, or so many ways that any old tilting will do.
 */
interface Ask {
  size: number
  crowd: number
  walls: number
  pools: number
  shy: boolean
  /** Tilts a shortest way should take. */
  least: number
  most: number
}

/** Where the water starts, and where the first shy one is. ../play/lines has a word to say at both. */
export const WATER = 10
export const SHY = 20

const TRIES = 400
/** Positions looked at before a room counts as too much to think about. */
const THINK = 1500

/** What the numbers ask for. After about eighty they stop getting harder and only get different. */
export function askFor(no: number, dice: Dice): Ask {
  const hard = Math.min(1, no / 80)
  // A breather now and then: the climb is not a straight line.
  const easy = no > 10 && no % 5 === 1
  const jitter = roll(dice) * 2
  // The two numbers where something new turns up are about that and nothing else.
  const least = no === 1 ? 2 : no <= 4 ? 3 : no === WATER || no === SHY ? 4 : Math.max(4, Math.round(3.6 + hard * 7 + jitter - (easy ? 3 : 0)))
  const size = no <= 3 ? 5 : no <= 14 ? 5 + Math.round(roll(dice)) : 6 + Math.round(roll(dice))
  return {
    size,
    crowd: no <= 2 ? 2 : no <= 8 ? 3 : 3 + Math.floor(roll(dice) * (1.4 + hard * 1.5)),
    walls: size - 2 + Math.floor(roll(dice) * size),
    pools: no < WATER ? 0 : no === WATER ? 3 : no === SHY ? 0 : Math.floor(roll(dice) * 4),
    shy: no === SHY || (no > SHY && roll(dice) < 0.35),
    least,
    most: least + (no <= 12 ? 1 : 3),
  }
}

/** One, from its number: a few milliseconds, so nobody has to plan ahead for it. */
export function roomAt(no: number): Room {
  const dice = { dice: Math.imul(no, 0x9e3779b1) >>> 0 }
  const ask = askFor(no, dice)
  let nearest: Room | null = null
  for (let go = 0; go < TRIES; go++) {
    const room = throwTogether(no, ask, dice)
    if (!room) continue
    const answer = solve(room, room.start, THINK)
    if (!answer) continue
    const par = answer.way.length
    const good = par >= ask.least && par <= ask.most && (no <= 4 || answer.ways <= Math.max(2, par / 2))
    if (good) return { ...room, par }
    // Not what was asked for, but there is a way: the longest of those will do if nothing better turns up.
    if (par <= ask.most && par > (nearest?.par ?? 0)) nearest = { ...room, par }
  }
  return nearest ?? plain(no)
}

function throwTogether(no: number, { size, crowd, walls, pools, shy }: Ask, dice: Dice): Room | null {
  const tiles = shuffled(dice, Array.from({ length: size * size }, (_, tile) => tile))
  const room: Room = { no, wide: size, high: size, start: tiles.splice(0, crowd), walls: tiles.splice(0, walls).sort((a, b) => a - b), pools: tiles.splice(0, pools).sort((a, b) => a - b), shy, par: 0 }
  // Everybody comes alone.
  const alone = new Set(huddles(room, room.start)).size === crowd
  return alone && !together(room, room.start) ? room : null
}

/** Two people, one pillar: for a number that four hundred throws did nothing for. */
const plain = (no: number): Room => ({ no, wide: 5, high: 5, walls: [2], pools: [], start: [10, 24], shy: false, par: solve({ no, wide: 5, high: 5, walls: [2], pools: [], start: [10, 24], shy: false, par: 0 })?.way.length ?? 0 })
