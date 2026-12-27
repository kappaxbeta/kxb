import { DIRS, DX, DY, FLOOR, H, W, gap, index, opposite, wrapX, type Dir } from './grid'
import type { Game } from './game'
import { mercyFor } from './pity'

/**
 * A player for the demo behind the cover: head for the nearest shard, don't
 * walk into anything that is hunting, and chase anything that is scared.
 *
 * One breadth-first search a frame over five hundred tiles - nothing - with
 * the tiles around every hunting glitch treated as wall. When that leaves no
 * way to any shard, it searches again without the fear and takes its chances.
 *
 * Two habits keep it from looking like a bot. It does not turn round unless
 * something is actually close - two goals swapping places as the glitches move
 * otherwise has it pacing one corridor for a minute. And once the glitches
 * have gone shy (./pity) it stops being afraid of them, because they are.
 */
export function autopilot(game: Game): Dir | null {
  const p = game.picker
  if (p.progress !== 0) return null

  const shy = mercyFor(game.caught).shy
  const hunters = game.glitches.filter((g) => g.mode === 'out')
  const danger = new Uint8Array(W * H)
  if (!shy) {
    for (const g of hunters) {
      // Three tiles round it, and round the spot two ahead of it.
      const ahead = [g.x + DX[g.dir] * 2, g.y + DY[g.dir] * 2]
      for (const [cx, cy] of [[g.x, g.y], ahead])
        for (let dy = -3; dy <= 3; dy += 1)
          for (let dx = -3; dx <= 3; dx += 1)
            if (Math.abs(dx) + Math.abs(dy) <= 3 && cy + dy >= 0 && cy + dy < H) danger[index(cx + dx, cy + dy)] = 1
    }
  }
  const threatened = !shy && hunters.some((g) => gap(g.x, g.y, p.x, p.y) < 4)
  const prey = new Set(
    game.glitches.filter((g) => g.mode === 'scared' && gap(g.x, g.y, p.x, p.y) < 8).map((g) => index(g.x, g.y)),
  )
  const goal = (i: number) => (prey.size ? prey.has(i) : game.pickups[i] > 0)
  const back = threatened ? null : opposite(p.dir)
  return (
    search(game, goal, danger, back) ??
    search(game, goal, null, back) ??
    search(game, goal, null, null)
  )
}

function search(game: Game, goal: (i: number) => boolean, avoid: Uint8Array | null, not: Dir | null): Dir | null {
  const p = game.picker
  const first = new Int8Array(W * H).fill(-1)
  const queue: number[] = []
  for (const dir of DIRS) {
    if (dir === not) continue
    const x = wrapX(p.x + DX[dir])
    const y = p.y + DY[dir]
    const i = index(x, y)
    if (game.maze.tiles[i] !== FLOOR || avoid?.[i] || first[i] >= 0) continue
    first[i] = dir
    queue.push(x, y)
  }
  for (let head = 0; head < queue.length; head += 2) {
    const x = queue[head]
    const y = queue[head + 1]
    const i = index(x, y)
    if (goal(i)) return first[i] as Dir
    for (const dir of DIRS) {
      const nx = wrapX(x + DX[dir])
      const ny = y + DY[dir]
      if (ny < 0 || ny >= H) continue
      const j = index(nx, ny)
      if (first[j] >= 0 || game.maze.tiles[j] !== FLOOR || avoid?.[j]) continue
      first[j] = first[i]
      queue.push(nx, ny)
    }
  }
  return null
}
