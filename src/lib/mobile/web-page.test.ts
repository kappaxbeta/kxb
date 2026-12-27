import { describe, expect, it } from 'bun:test'
import { webStudioSchema } from '@kxb/api'
import { webPageAddress } from './web-page'

const BATTLE = '4396c1cd-6df5-403f-ace2-f7a5fbabdf23'

describe('webPageAddress', () => {
  it('opens the XO studio, also when no page is named, as an older app asks', () => {
    expect(webPageAddress('alpha', {})).toBe('/t/alpha/studio?only=xo')
    expect(webPageAddress('alpha', { page: 'studio' })).toBe('/t/alpha/studio?only=xo')
    expect(webPageAddress('alpha', { scene: BATTLE })).toBe(`/t/alpha/studio/video?scene=${BATTLE}`)
  })

  it('opens the lobby and the café', () => {
    expect(webPageAddress('alpha', { page: 'battle', mode: 'football' })).toBe('/t/alpha/battle?mode=football')
    expect(webPageAddress('alpha', { page: 'cafe' })).toBe('/t/alpha/cafe')
  })

  it('opens the Thingiverse where it lives, not at the address that redirects', () => {
    expect(webPageAddress('alpha', { page: 'thingiverse' })).toBe('/t/alpha/browse')
  })

  it('opens one match and one room', () => {
    expect(webPageAddress('alpha', { page: 'match', battleId: BATTLE })).toBe(`/t/alpha/battle/${BATTLE}`)
    expect(webPageAddress('alpha', { page: 'room', room: 'boxing' })).toBe('/t/alpha/rooms/boxing')
    expect(webPageAddress('alpha', { page: 'play', level: 'pity-king' })).toBe('/t/alpha/play/pity-king')
  })

  it('has no address for a match or a room nobody named', () => {
    expect(webPageAddress('alpha', { page: 'match' })).toBeNull()
    expect(webPageAddress('alpha', { page: 'room' })).toBeNull()
    expect(webPageAddress('alpha', { page: 'play' })).toBeNull()
  })

  it('cannot be walked out of the space', () => {
    expect(webPageAddress('alpha', { page: 'room', room: '../../ovaloffice' })).toBe(
      '/t/alpha/rooms/..%2F..%2Fovaloffice',
    )
    expect(webStudioSchema.safeParse({ page: 'match', battleId: '../x' }).success).toBe(false)
  })
})
