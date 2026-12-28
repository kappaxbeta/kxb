import { describe, expect, it } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { parseXp } from '@kxb/xp'
import { ARCADE_XPS, arcadeFrom, inArcade } from './arcade'
import type { XpSummary } from './catalogue'
import { playableByAnyone } from './solo'

const shipped = readdirSync('public/xp/xps').flatMap((file) => {
  const parsed = parseXp(JSON.parse(readFileSync(`public/xp/xps/${file}`, 'utf8')))
  return parsed.ok ? [{ id: file.replace('.xp.json', ''), document: parsed.document }] : []
})

const row = (id: string, playable = true) => ({ id, name: id, blurb: null, cover: null, playable }) as XpSummary

describe('the arcade', () => {
  it('has every cartridge we ship that is made for exactly one player', () => {
    const forOne = shipped.filter(({ document }) => document.rules?.players?.max === 1).map(({ id }) => id)
    expect(forOne).toContain('pity-asteroid')
    for (const id of forOne) expect(ARCADE_XPS, id).toContain(id)
  })

  it('has nothing in it that a stranger could not play alone', () => {
    for (const id of ARCADE_XPS) {
      const xp = shipped.find((one) => one.id === id)
      expect(xp, id).toBeDefined()
      expect(playableByAnyone(xp!.document), id).toBe(true)
    }
  })

  it('keeps its own order, and leaves out what is off the shelf or no longer for one', () => {
    const games = arcadeFrom([row('pity'), row('pity-king', false), row('boxing'), row('pity-asteroid')])
    expect(games.map((game) => game.id)).toEqual(['pity-asteroid', 'pity'])
  })

  it('is where a game on the wall leads back to, and nothing else', () => {
    expect(inArcade(row('pity-asteroid'))).toBe(true)
    expect(inArcade(row('pity-king', false))).toBe(false)
    expect(inArcade(row('boxing'))).toBe(false)
  })
})
