import { describe, expect, test } from 'bun:test'
import { joinPathFrom } from './join-path'

const origin = 'https://kxb.team'
const token = 'aB3_dE5-fG7hJ9kL1mN2pQ4rS6tU8vW0xY'

describe('joinPathFrom', () => {
  test('a guest link on this site becomes the guest door', () => {
    expect(joinPathFrom(`https://kxb.team/g/${token}`, origin)).toBe(`/g/${token}`)
    expect(joinPathFrom(`  https://kxb.team/g/${token}/ `, origin)).toBe(`/g/${token}`)
  })

  test('a code, typed however it was read aloud, becomes the join form', () => {
    expect(joinPathFrom('abc-234', origin)).toBe('/join?c=ABC234')
    expect(joinPathFrom('  ab c234 ', origin)).toBe('/join?c=ABC234')
  })

  test("the web's own join address carries its code across", () => {
    expect(joinPathFrom('https://kxb.team/join?c=abc234', origin)).toBe('/join?c=ABC234')
  })

  test('another site is refused, however much it looks like ours', () => {
    expect(joinPathFrom(`https://evil.example/g/${token}`, origin)).toBeNull()
    expect(joinPathFrom(`https://kxb.team.evil.example/g/${token}`, origin)).toBeNull()
    expect(joinPathFrom('https://evil.example/join?c=ABC234', origin)).toBeNull()
  })

  test('other pages on this site, and anything that is not a code, are refused', () => {
    expect(joinPathFrom('https://kxb.team/t/acme/battle', origin)).toBeNull()
    expect(joinPathFrom('https://kxb.team/join?c=nope', origin)).toBeNull()
    expect(joinPathFrom('hello there', origin)).toBeNull()
    expect(joinPathFrom('', origin)).toBeNull()
    // O and I are not in the alphabet: a misheard code, not a mistyped one.
    expect(joinPathFrom('ABCO23', origin)).toBeNull()
  })
})
