import { describe, expect, test } from 'bun:test'
import { DOOR, FLOOR, H, NEST, W, WALL, index, kindAt } from './grid'
import { PRISM, SHARD, distances, exits, growMaze } from './maze'

/**
 * The generator's four promises (see ./maze), held across a few hundred seeds:
 * the same seed grows the same maze, the right half mirrors the left, nothing
 * is a dead end, and everything with a shard on it can be reached.
 */
const SEEDS = Array.from({ length: 300 }, (_, i) => (i * 104729 + 17) % 60_000_000)

describe('growMaze', () => {
  test('a seed is a maze', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      expect(growMaze(seed).tiles).toEqual(growMaze(seed).tiles)
    }
    expect(growMaze(1).tiles).not.toEqual(growMaze(2).tiles)
  })

  test('mirrored down the middle', () => {
    for (const seed of SEEDS) {
      const { tiles } = growMaze(seed)
      for (let y = 0; y < H; y += 1)
        for (let x = 0; x < W; x += 1) expect(kindAt(tiles, x, y)).toBe(kindAt(tiles, W - 1 - x, y))
    }
  })

  test('no dead ends, and every shard can be picked', () => {
    for (const seed of SEEDS) {
      const maze = growMaze(seed)
      const reach = distances(maze.tiles, maze.start, (kind) => kind === FLOOR)
      let shards = 0
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const i = index(x, y)
          if (maze.tiles[i] === FLOOR) {
            expect(exits(maze.tiles, x, y)).toBeGreaterThanOrEqual(2)
            expect(reach[i]).toBeGreaterThanOrEqual(0)
          }
          if (maze.pickups[i]) {
            expect(maze.tiles[i]).toBe(FLOOR)
            shards += 1
          }
        }
      }
      expect(shards).toBeGreaterThan(120)
      expect([...maze.pickups].filter((p) => p === PRISM)).toHaveLength(4)
      expect([...maze.pickups].filter((p) => p === SHARD).length).toBe(shards - 4)
    }
  })

  test('every glitch can get out of the nest and back in', () => {
    for (const seed of SEEDS) {
      const maze = growMaze(seed)
      expect(maze.tiles[index(maze.door.x, maze.door.y)]).toBe(DOOR)
      for (const home of maze.homes) {
        expect(maze.toExit[index(home.x, home.y)]).toBeGreaterThanOrEqual(0)
        expect([NEST, FLOOR]).toContain(maze.tiles[index(home.x, home.y)])
      }
      // From anywhere the picker can stand, a picked glitch finds its way home.
      for (let i = 0; i < maze.tiles.length; i += 1)
        if (maze.tiles[i] === FLOOR) expect(maze.toNest[i]).toBeGreaterThanOrEqual(0)
      expect(maze.tiles[index(maze.start.x, maze.start.y)]).not.toBe(WALL)
    }
  })
})
