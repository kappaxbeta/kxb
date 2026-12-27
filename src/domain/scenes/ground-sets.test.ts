import { describe, expect, test } from 'bun:test'
import { WORLD_TEMPLATES } from '@/domain/lounge/templates'
import { GROUND_SET_IDS, groundOfSet, groundSetBlocks, groundSets } from '@/domain/scenes/ground-sets'
import { parseScene } from '@/domain/studio/scene'

describe('the ready-made grounds, as sets', () => {
  test('every one has an id of its own that a scene will keep', () => {
    const ids = groundSets().map((world) => world.id)
    expect(new Set(ids).size).toBe(WORLD_TEMPLATES.length)
    for (const id of ids) expect(parseScene({ set: { worldId: id } }).set).toEqual({ worldId: id })
  })

  test('an id finds its ground, and a stranger finds nothing', () => {
    expect(groundOfSet(GROUND_SET_IDS['living-room'])?.id).toBe('living-room')
    expect(groundOfSet('3f7c1c2e-9a4b-4d1e-8c55-1b2a3c4d5e6f')).toBeUndefined()
  })

  test('never two blocks in one cell, and the rug is on top of the floor', () => {
    for (const template of WORLD_TEMPLATES) {
      const cells = groundSetBlocks(template).map((b) => `${b.x},${b.y},${b.z}`)
      expect(new Set(cells).size).toBe(cells.length)
    }
    const room = groundSetBlocks(groundOfSet(GROUND_SET_IDS['living-room'])!)
    expect(room.find((b) => b.x === 0 && b.y === 0 && b.z === 2)?.model).toBe('striped_block_red')
  })

  test('the living room leaves the stage clear and the lens unblocked', () => {
    const blocks = groundSetBlocks(groundOfSet(GROUND_SET_IDS['living-room'])!)
    const standing = blocks.filter((block) => block.y > 0)

    // The floor a scene is played on, and everything between it and the sofa.
    expect(standing.some((b) => Math.abs(b.x) <= 3 && b.z > -3 && b.z < 6)).toBe(false)
    // Nothing taller than the sofa in front of the lens.
    expect(standing.filter((b) => Math.abs(b.x) <= 4 && b.z >= 6).every((b) => b.y <= 2)).toBe(true)
  })
})
