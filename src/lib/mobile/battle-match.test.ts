import { describe, expect, it } from 'bun:test'
import { opensLevels, playableInApp } from './battle-match'

const ask = (query: string) => new Request(`https://kxb.team/api/m/v1/spaces/alpha/battles${query}`)

describe('matches fought in a level', () => {
  it('are kept from an app that never asked for them, which is 1.0.0', () => {
    const levels = opensLevels(ask(''))
    expect(levels).toBe(false)
    expect(playableInApp({ xpId: 'boxing' }, levels)).toBe(false)
    expect(playableInApp({ xpId: null }, levels)).toBe(true)
  })

  it('are sent to an app that did', () => {
    const levels = opensLevels(ask('?xp=1'))
    expect(playableInApp({ xpId: 'boxing' }, levels)).toBe(true)
    expect(playableInApp({ xpId: null }, levels)).toBe(true)
  })
})
