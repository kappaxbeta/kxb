import { describe, expect, it } from 'bun:test'
import { existsSync } from 'node:fs'
import { ARCADE_XPS, type ArcadeGame } from './arcade'
import { FRONT_PICKS, frontArcade } from './front'

const game = (id: string, cover: string | null = `/xp/shots/${id}.png`): ArcadeGame => ({
  id,
  name: id,
  blurb: null,
  gamepad: true,
  cover,
})
const everything = ARCADE_XPS.map((id) => game(id))

describe('the front page arcade', () => {
  it('opens with the racer, Kappa Digital and golf, whatever order the Arcade is in', () => {
    const { picks } = frontArcade(everything)
    expect(picks.map(({ id }) => id)).toEqual(['pity-racer', 'kappa-digital', 'pity-golf'])
  })

  it('follows with eight others in the Arcade order, none of them twice', () => {
    const { more, total } = frontArcade(everything)
    const others = ARCADE_XPS.filter((id) => !FRONT_PICKS.some((pick) => pick === id))
    expect(more.map(({ id }) => id)).toEqual(others.slice(0, 8))
    expect(total).toBe(ARCADE_XPS.length)
  })

  it('leaves out a pick that is off the shelf, and a small one with no picture', () => {
    const { picks, more } = frontArcade([game('pity-golf'), game('pity', null), game('pity-king')])
    expect(picks.map(({ id }) => id)).toEqual(['pity-golf'])
    expect(more.map(({ id }) => id)).toEqual(['pity-king'])
  })

  it('has a picture in the repository for every pick', () => {
    for (const id of FRONT_PICKS) expect(existsSync(`public/xp/shots/${id}.png`), id).toBe(true)
  })
})
