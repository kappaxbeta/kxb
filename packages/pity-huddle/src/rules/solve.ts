import { DIRS, together, type Dir, type Room } from './room'
import { tilt } from './tilt'

/**
 * Tries every tilt there is, one deeper at a time, so the first way it finds is
 * a shortest one. There is no luck anywhere in the rules, which is what makes
 * this an answer and not an opinion.
 */
export interface Answer {
  way: Dir[]
  /** How many shortest ways there are. */
  ways: number
  /** Positions seen before it was found: how much room there is to be wrong in. */
  seen: number
}

interface Node {
  crowd: number[]
  ways: number
  from: Node | null
  by: Dir | null
}

/** Everybody but the shy one is the same as everybody else, so only the tiles count. */
const keyOf = (room: Room, crowd: readonly number[]) => (room.shy ? [...crowd.slice(1)] : [...crowd]).sort((a, b) => a - b).join()

/** Null if it cannot be done from here, or not without looking at more than `most` positions. */
export function solve(room: Room, from: readonly number[] = room.start, most = 20_000): Answer | null {
  if (together(room, from)) return { way: [], ways: 1, seen: 1 }
  const seen = new Set([keyOf(room, from)])
  let level: Node[] = [{ crowd: [...from], ways: 1, from: null, by: null }]
  while (level.length > 0) {
    const deeper = new Map<string, Node>()
    let done: Node | null = null
    let ways = 0
    for (const node of level) {
      for (const dir of DIRS) {
        const after = tilt(room, node.crowd, dir)
        if (!after || after.wet.length > 0) continue
        const key = keyOf(room, after.crowd)
        if (seen.has(key)) continue
        const same = deeper.get(key)
        if (same) {
          same.ways += node.ways
          if (together(room, after.crowd)) ways += node.ways
          continue
        }
        const one: Node = { crowd: after.crowd, ways: node.ways, from: node, by: dir }
        deeper.set(key, one)
        if (!together(room, after.crowd)) continue
        done ??= one
        ways += node.ways
      }
    }
    if (done) return { way: wayTo(done), ways, seen: seen.size }
    for (const key of deeper.keys()) seen.add(key)
    if (seen.size > most) return null
    level = [...deeper.values()]
  }
  return null
}

function wayTo(node: Node): Dir[] {
  const way: Dir[] = []
  for (let one: Node | null = node; one?.by != null; one = one.from) way.unshift(one.by)
  return way
}
