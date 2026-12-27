import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * Every bought body, held to the skeleton the shared clips were made for.
 *
 * The clips write each joint's position as well as its turn, so a joint resting
 * anywhere else is dragged to where the Knight's is. That is how Big Bram spent
 * his first months on sale with his head in his chest: he loaded, he walked, and
 * nothing failed. The big bodies carry spacers now - see `scripts/cast/settle.ts` -
 * and what is checked here is the sum: nobody moves when the clip takes hold.
 */
const PACKS = path.join(import.meta.dir, '../../../../public/xp/packs')

interface Glb {
  nodes: { name: string; translation?: number[]; rotation?: number[]; children?: number[] }[]
  skins: { joints: number[] }[]
  images?: unknown[]
}

function read(file: string): Glb {
  const bytes = readFileSync(path.join(PACKS, file))
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as Glb
}

/** Every joint by name, with where it rests on its parent. */
function joints(glb: Glb): Map<string, { at: number[]; turn: number[] }> {
  return new Map(
    glb.skins[0]!.joints.map((index) => {
      const node = glb.nodes[index]!
      return [node.name, { at: node.translation ?? [0, 0, 0], turn: node.rotation ?? [0, 0, 0, 1] }]
    }),
  )
}

const shared = joints(read('adventurers/Knight.glb'))

const cast = ['adventurers', 'kappa', 'skeletons', 'mystery'].flatMap((pack) =>
  readdirSync(path.join(PACKS, pack))
    .filter((file) => file.endsWith('.glb'))
    .map((file) => `${pack}/${file}`),
)

describe("Kay's cast", () => {
  test('is all here', () => {
    expect(cast).toHaveLength(128)
  })

  test.each(cast)('%s stands where the clips will put it, with its paint inside', (file) => {
    const glb = read(file)
    const own = joints(glb)
    expect([...own.keys()].sort()).toEqual([...shared.keys()].sort())
    for (const [name, joint] of shared) {
      joint.at.forEach((value, axis) => expect(Math.abs(own.get(name)!.at[axis]! - value)).toBeLessThan(0.01))
      // q and -q are one rotation, so compare the angle rather than the numbers.
      const turn = joint.turn.reduce((sum, value, axis) => sum + value * own.get(name)!.turn[axis]!, 0)
      expect(Math.abs(turn)).toBeCloseTo(1, 3)
    }
    // The orc arrived without one, and an unpainted body is a white one.
    expect(glb.images?.length).toBeGreaterThan(0)
  })
})
