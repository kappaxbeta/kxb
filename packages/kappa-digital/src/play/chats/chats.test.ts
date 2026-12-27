import { describe, expect, it } from 'bun:test'
import { begin, type Who } from '../../village'
import { Chatter, VOICES } from './index'

const village = begin(1, 'dragon', '', 0)
describe('small talk', () => {
  it('starts with a hello, and does not repeat itself before everything has been said', () => {
    for (const who of Object.keys(VOICES) as Who[]) {
      const chatter = new Chatter()
      const moment = { village, night: 0, visiting: false, glowing: false }
      const first = chatter.next(who, moment)
      expect(first).toBe(VOICES[who].chats[0])
      const always = VOICES[who].chats.filter((one) => !one.when)
      const heard = always.map(() => chatter.next(who, moment))
      expect(new Set(heard)).toEqual(new Set(always))
      expect(chatter.next(who, moment).when).toBeUndefined()
    }
  })
  it('notices when somebody has walked into the house', () => {
    const chatter = new Chatter()
    chatter.next('turtle', { village, night: 0, visiting: false, glowing: false })
    expect(chatter.next('turtle', { village, night: 0, visiting: true, glowing: false }).say).toContain('televisions')
  })
  it('always has two things to say back, and an answer to both', () => {
    for (const { chats, thanks } of Object.values(VOICES)) {
      expect(thanks.length).toBeGreaterThan(1)
      for (const { say, answers } of chats) {
        expect(answers).toHaveLength(2)
        for (const line of [say, ...answers.flat()]) expect(line.length).toBeLessThan(125)
      }
    }
  })
})
