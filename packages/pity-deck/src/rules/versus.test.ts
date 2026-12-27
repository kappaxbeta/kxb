import { describe, expect, it } from 'bun:test'
import { faceOf } from '../cards'
import { canPlay } from './perform'
import { hear, lay, meet, pass, standing, type Match } from './versus'

/** Plays every card it can, as they come. */
function turn(match: Match, watch: (match: Match) => void): Match {
  let now = match
  for (let more = true; more && now.run.stage.at === 'fight'; ) {
    const card = now.run.fight.hand.find((one) => canPlay(now.run, one.uid))
    more = card !== undefined
    if (card) now = lay(now, card.uid).match
    watch(now)
  }
  return now
}

describe('two people', () => {
  it('always agree on how both of them stand, and exactly one of them wins', () => {
    const extras = ['guilt-trip', 'crocodile-tears', 'sob-story', 'group-hug', 'main-character']
    for (let seed = 1; seed < 60; seed++) {
      let [a, b] = [meet(seed, 'B', extras, 0, true), meet(seed + 1000, 'A', extras, 2, false)]
      for (let round = 0; round < 80 && a.run.stage.at === 'fight' && b.run.stage.at === 'fight'; round++) {
        a = turn(a, (now) => {
          b = hear(b, standing(now)).match
          expect(standing(b).me.hp).toBe(standing(now).them.hp)
          expect(standing(b).them).toEqual(standing(now).me)
        })
        if (a.run.stage.at !== 'fight') break
        a = pass(a)
        b = hear(b, standing(a)).match
        expect(b.mine && !a.mine && a.round === b.round).toBe(true)
        // Static may have finished them at the start of their turn, and that has to be heard too.
        a = hear(a, standing(b)).match
        ;[a, b] = [b, a]
      }
      expect([a.run.stage.at, b.run.stage.at].sort()).toEqual(['lost', 'won'])
    }
  })
  it('ignores what is said out of turn or twice', () => {
    const [a, b] = [meet(1, 'B', [], 0, true), meet(2, 'A', [], 0, false)]
    expect(hear(a, standing(b)).match).toBe(a)
    const after = pass(a)
    const once = hear(b, standing(after)).match
    expect(once.mine).toBe(true)
    expect(once.run.fight.hand).toHaveLength(5)
    expect(hear(once, standing(after)).match).toBe(once)
    expect(hear(b, { ...standing(after), round: 7 }).match).toBe(b)
    expect(lay(b, b.run.fight.hand[0].uid).beats).toHaveLength(0)
  })
  it('takes guilt off hits, and gives it back when the turn is over', () => {
    const [a, b] = [meet(1, 'B', [], 0, true), meet(2, 'A', [], 0, false)]
    const said = standing(pass(a))
    const guilty = hear(b, { ...said, them: { ...said.them, guilt: 50 } }).match
    const poke = guilty.run.fight.hand.find((card) => faceOf(card.id).id === 'poke')!
    expect(standing(lay(guilty, poke.uid).match).them.hp).toBe(45)
    const done = pass(guilty)
    expect([done.guilt, standing(done).me.hype]).toEqual([49, 0])
  })
})
