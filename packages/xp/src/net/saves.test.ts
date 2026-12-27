import { describe, expect, test } from 'bun:test'
import { memoryHost, memorySaves, memoryShelf, missingCapabilities, SaveStale } from './host'

const ann = { id: 'ann', name: 'Ann' }
const bob = { id: 'bob', name: 'Bob' }

describe('saved games', () => {
  test('are written, listed, opened and deleted, by the player whose they are', async () => {
    const shelf = memoryShelf()
    const saves = memorySaves(ann, shelf)
    const state = { gold: 3 }
    const made = await saves.save({ name: 'First', data: state })
    state.gold = 99
    expect((await saves.load(made.id)).data).toEqual({ gold: 3 })
    expect(await saves.list()).toHaveLength(1)
    expect(await memorySaves(bob, shelf).list()).toHaveLength(0)
    await expect(memorySaves(bob, shelf).load(made.id)).rejects.toThrow('no such save')
    await saves.remove(made.id)
    expect(await saves.list()).toHaveLength(0)
  })

  test('refuse a write that was played on from an older one', async () => {
    const saves = memorySaves(ann)
    const made = await saves.save({ name: 'One', data: 1 })
    await saves.save({ id: made.id, version: made.version, name: 'One', data: 2 })
    await expect(saves.save({ id: made.id, version: made.version, name: 'One', data: 3 })).rejects.toBeInstanceOf(SaveStale)
    expect((await saves.load(made.id)).data).toBe(2)
  })

  test('can be opened by a second player with the code, and by no third', async () => {
    const shelf = memoryShelf()
    const made = await memorySaves(ann, shelf).save({ name: 'Ours', data: {} })
    const code = await memorySaves(ann, shelf).share!(made.id)
    const joined = await memorySaves(bob, shelf).join!(code)
    expect(joined).toMatchObject({ owned: false, seat: 1 })
    expect(joined.players.map((one) => one.name)).toEqual(['Ann', 'Bob'])
    await expect(memorySaves({ id: 'cat', name: 'Cat' }, shelf).join!(code)).rejects.toThrow('taken')
    // Leaving is not deleting.
    await memorySaves(bob, shelf).remove(made.id)
    expect(await memorySaves(ann, shelf).list()).toHaveLength(1)
  })

  test('are a thing a document can ask a host for', () => {
    const host = memoryHost({ player: ann })
    expect(missingCapabilities(host, ['saves'])).toEqual([])
    expect(missingCapabilities({ ...host, saves: undefined }, ['saves'])).toEqual(['saves'])
  })
})
