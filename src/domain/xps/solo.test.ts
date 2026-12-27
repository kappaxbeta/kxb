import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { parseXp } from '@kxb/xp'
import { playableAlone, playableByAnyone } from './solo'

describe('playing a level alone', () => {
  it('opens a one-player cartridge and an ordinary level', () => {
    expect(playableAlone({ framed: true, players: { min: 1 } }, [])).toBe(true)
    expect(playableAlone({ framed: false, players: { min: 1 } }, [])).toBe(true)
  })

  it('does not offer a game made for two', () => {
    expect(playableAlone({ framed: false, players: { min: 2 } }, [])).toBe(false)
  })

  it('gives a level your name, and a cartridge nothing without a room', () => {
    expect(playableAlone({ framed: false, players: { min: 1 } }, ['identity'])).toBe(true)
    expect(playableAlone({ framed: true, players: { min: 1 } }, ['identity'])).toBe(false)
  })

  it('does not open a level that needs a channel or a store', () => {
    expect(playableAlone({ framed: false, players: { min: 1 } }, ['network'])).toBe(false)
    expect(playableAlone({ framed: false, players: { min: 1 } }, ['identity', 'persistence'])).toBe(false)
  })
})

describe('playing a level from the shop front, with no account', () => {
  const shipped = (id: string) => {
    const parsed = parseXp(JSON.parse(readFileSync(`public/xp/xps/${id}.xp.json`, 'utf8')))
    if (!parsed.ok) throw new Error(id)
    return parsed.document
  }

  it('is every one-player game we ship', () => {
    for (const id of ['pity-shooter', 'pity-golf', 'pity-king', 'pity-invasion', 'pity', 'floppy-bird', 'first-room']) {
      expect(playableByAnyone(shipped(id)), id).toBe(true)
    }
  })

  it('is not one that needs an opponent, a purse or a table', () => {
    for (const id of ['boxing', 'maumau', 'mensch', 'dream-restaurant', 'peepz-world']) {
      expect(playableByAnyone(shipped(id)), id).toBe(false)
    }
  })
})
