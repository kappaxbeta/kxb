import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * The critters and the cowhands are generated rather than bought, so nobody upstream is keeping
 * their skeleton honest. A rebuild that nudged one shared joint would still
 * load, still animate, and stand every one slightly inside out.
 */
const PACKS = path.join(import.meta.dir, '../../../../public/xp/packs')
const bodies = ['critters', 'western'].flatMap((pack) =>
  readdirSync(path.join(PACKS, pack))
    .filter((file) => file.endsWith('.glb'))
    .map((file) => `${pack}/${file}`),
)

interface Node {
  name: string
  translation?: number[]
  rotation?: number[]
  children?: number[]
}
interface Glb {
  nodes: Node[]
  skins: { joints: number[] }[]
  animations?: { name: string; channels: { target: { node: number } }[] }[]
}

function read(file: string): Glb {
  const bytes = readFileSync(path.join(PACKS, file))
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as Glb
}

/** Every joint by name, with where it sits on its parent. */
function joints(glb: Glb): Map<string, { parent: string | undefined; at: number[]; turn: number[] }> {
  const parent = new Map(glb.nodes.flatMap((node) => (node.children ?? []).map((child) => [child, node.name] as const)))
  return new Map(
    glb.skins[0].joints.map((index) => {
      const node = glb.nodes[index]
      return [node.name, { parent: parent.get(index), at: node.translation ?? [0, 0, 0], turn: node.rotation ?? [0, 0, 0, 1] }]
    }),
  )
}

const shared = joints(read('adventurers/Knight.glb'))

describe('the bodies we build ourselves', () => {
  test('come in twelve colours, and the cowhands in four more', () => {
    const bases = bodies.filter((file) => !file.includes('_'))
    expect(bases.sort()).toEqual([
      'critters/Kappa.glb',
      'critters/KappaButterfly.glb',
      'critters/KappaTurtle.glb',
      'western/Cowboy.glb',
      'western/Cowgirl.glb',
    ])
    for (const base of bases) {
      const name = base.replace('.glb', '')
      expect(bodies.filter((file) => file === base || file.startsWith(`${name}_`))).toHaveLength(name.startsWith('western/') ? 16 : 12)
    }
  })

  test.each(bodies)('%s stands on the shared rig, joint for joint', (file) => {
    const own = joints(read(file))
    for (const [name, joint] of shared) {
      const mine = own.get(name)
      expect(mine?.parent).toBe(joint.parent)
      joint.at.forEach((value, axis) => expect(mine!.at[axis]).toBeCloseTo(value, 4))
      // q and -q are one rotation, so compare the angle rather than the numbers.
      expect(Math.abs(joint.turn.reduce((sum, value, axis) => sum + value * mine!.turn[axis], 0))).toBeCloseTo(1, 4)
    }
  })

  test.each(bodies)('%s moves only the bones the shared clips leave alone', (file) => {
    const glb = read(file)
    expect(glb.animations?.map((clip) => clip.name)).toContain('Alive')
    const moved = glb.animations!.flatMap((clip) => clip.channels.map((one) => glb.nodes[one.target.node].name))
    expect(moved.filter((name) => shared.has(name))).toEqual([])
  })
})
