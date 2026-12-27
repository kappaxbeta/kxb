import { describe, expect, test } from 'bun:test'
import { CARDS, CRIMES, FACES, OPENERS, SENTENCES } from '../cases'
import { clean } from './clean'
import { GAGGED, HAND, LETTERS, personOf, ranking, type Court } from './court'
import { enter, leave } from './door'
import { canPlay, lettersFor, play } from './play'
import { handIn, vote } from './say'
import { begin, casesLeft, TIMES } from './session'
import { adjourn, step } from './step'
import { counts, earned, tops } from './tally'
import { court, until, wait } from './testing'

const abc = ['ann', 'bob', 'cat']
const all = (at: Court, say = (id: string) => `it was not ${id}`) => at.people.forEach((one) => handIn(at, one.id, [say(one.id)]))
const placeOf = (at: Court, id: string) => at.trial!.excuses.findIndex((one) => one.by === id)
const votes = (at: Court, choices: Record<string, string>) => Object.entries(choices).forEach(([by, whom]) => vote(at, by, placeOf(at, whom)))
/** One whole case in which everybody writes, and votes as told. */
const tryCase = (at: Court, choices: Record<string, string>) => {
  until(at, 'writing')
  all(at)
  until(at, 'voting')
  votes(at, choices)
  until(at, 'verdict')
}

describe('a trial', () => {
  test('goes from the charge to the verdict, and the points go to who was voted for', () => {
    const at = court(abc)
    expect(at.phase).toBe('charge')
    expect(at.trial!.accused).toBe('ann')
    tryCase(at, { ann: 'bob', bob: 'cat', cat: 'bob' })
    expect(at.people.map((one) => one.score)).toEqual([0, 2, 1])
    expect(at.trial!.sorry).toBe('ann')
    expect(personOf(at, 'ann')!.hand).toHaveLength(1)
    expect(at.best).toMatchObject({ by: 'bob', votes: 2, name: 'BOB' })
  })

  test('does not wait for the clock when everybody is done, and does when somebody is not', () => {
    const at = court(abc)
    until(at, 'writing')
    handIn(at, 'ann', ['a'])
    handIn(at, 'bob', ['b'])
    wait(at, 5)
    expect(at.phase).toBe('writing')
    handIn(at, 'cat', ['c'])
    wait(at, 1.2)
    expect(at.phase).toBe('reading')
  })

  test('lets somebody take their excuse back before the page turns', () => {
    const at = court(abc)
    until(at, 'writing')
    all(at)
    step(at, 0.5)
    handIn(at, 'bob', [])
    wait(at, 5)
    expect(at.phase).toBe('writing')
    expect(at.left).toBeGreaterThan(TIMES.writing - 10)
  })

  test('nobody can vote for their own excuse, or outside the vote, or for nothing', () => {
    const at = court(abc)
    until(at, 'writing')
    expect(vote(at, 'ann', 0)).toBe(false)
    all(at)
    until(at, 'voting')
    for (const id of abc) expect(vote(at, id, placeOf(at, id))).toBe(false)
    expect(vote(at, 'ann', 99)).toBe(false)
    expect(vote(at, 'ann', -1)).toBe(false)
    expect(vote(at, 'nobody', 0)).toBe(false)
    expect(at.trial!.votes).toEqual([])
    votes(at, { ann: 'bob' })
    votes(at, { ann: 'cat' })
    expect(at.trial!.votes).toHaveLength(1)
  })

  test('the accused walks free on their own excuse, for a point', () => {
    const at = court(abc)
    tryCase(at, { bob: 'ann', cat: 'ann', ann: 'bob' })
    expect(personOf(at, 'ann')!.score).toBe(3)
    const shared = court(abc)
    tryCase(shared, { bob: 'ann', ann: 'bob', cat: 'cat' })
    expect(personOf(shared, 'ann')!.score).toBe(1)
  })

  test('nobody writing, one writing, and nobody voting all end in a verdict', () => {
    const silent = court(abc)
    until(silent, 'verdict')
    expect(silent.trial).toMatchObject({ sorry: '', excuses: [], votes: [] })
    const one = court(abc)
    until(one, 'writing')
    handIn(one, 'bob', ['only me'])
    until(one, 'verdict')
    expect(one.trial!.sorry).toBe('')
    const shy = court(abc)
    until(shy, 'writing')
    all(shy)
    until(shy, 'verdict')
    expect(tops(shy.trial!)).toEqual([])
    expect(shy.trial!.sorry).not.toBe('')
  })

  test('everybody is accused as often as everybody else, and then it is over', () => {
    for (const [many, laps] of [[3, 2], [4, 2], [5, 1], [8, 1]] as const) {
      const at = court(Array.from({ length: many }, (_, index) => `p${index}`))
      let cases = 0
      let last = 0
      until(at, 'done', () => {
        if (at.trial!.no !== last) cases += 1
        last = at.trial!.no
        if (at.phase === 'verdict') at.left = 0
      })
      expect(cases).toBe(many * laps)
      expect(at.people.every((one) => one.accused === laps)).toBe(true)
      expect(new Set(at.used).size).toBe(cases)
    }
  })

  test('needs three', () => {
    const at = court(['ann', 'bob'])
    expect(at.phase).toBe('lobby')
  })
})

describe('pity', () => {
  test('goes to the lowest vote, of those the lowest score, and never to silence', () => {
    const at = court(abc)
    tryCase(at, { ann: 'bob', bob: 'ann', cat: 'bob' })
    expect(at.trial!.sorry).toBe('cat')
    at.left = 0
    until(at, 'charge')
    until(at, 'writing')
    handIn(at, 'ann', ['a'])
    handIn(at, 'bob', ['b'])
    until(at, 'voting')
    votes(at, { cat: 'bob' })
    until(at, 'verdict')
    expect(at.trial!.sorry).toBe('ann')
  })

  test('is a point instead when there is no next case, or no room in the hand', () => {
    const at = court(abc)
    for (const one of at.people) one.accused = 2
    expect(casesLeft(at)).toBe(0)
    tryCase(at, { ann: 'bob', bob: 'cat', cat: 'bob' })
    expect(at.trial!.gift).toBe('')
    expect(personOf(at, 'ann')).toMatchObject({ score: 1, hand: [], pitied: 1 })
    const full = court(abc)
    personOf(full, 'ann')!.hand = CARDS.slice(0, HAND)
    tryCase(full, { ann: 'bob', bob: 'cat', cat: 'bob' })
    expect(personOf(full, 'ann')!.hand).toHaveLength(HAND)
    expect(personOf(full, 'ann')!.score).toBe(1)
  })

  test('a card can only be played once, by its owner, in its part of the case', () => {
    const at = court(abc)
    personOf(at, 'ann')!.hand = ['tissues', 'mum']
    until(at, 'writing')
    expect(play(at, 'ann', 'tissues')).toBe(false)
    expect(play(at, 'bob', 'mum')).toBe(false)
    expect(play(at, 'ann', 'mum')).toBe(true)
    expect(play(at, 'ann', 'mum')).toBe(false)
    expect(personOf(at, 'ann')!.hand).toEqual(['tissues'])
  })
})

/** A case with one card played by Ann, and what it changed. */
const withCard = (card: (typeof CARDS)[number], before?: (at: Court) => void) => {
  const at = court(abc)
  personOf(at, 'ann')!.hand = [card]
  before?.(at)
  until(at, FACES[card].when === 'writing' ? 'writing' : 'voting', () => at.phase === 'writing' && all(at))
  expect(play(at, 'ann', card)).toBe(true)
  return at
}

describe('every sympathy card does something', () => {
  test('YOUR MUM votes for you', () => {
    const at = withCard('mum')
    all(at)
    until(at, 'voting')
    expect(counts(at.trial!)[placeOf(at, 'ann')]).toBe(1)
  })
  test('BOX OF TISSUES counts your vote twice', () => {
    const at = withCard('tissues')
    votes(at, { ann: 'bob', cat: 'bob' })
    expect(counts(at.trial!)[placeOf(at, 'bob')]).toBe(3)
  })
  test('EMOTIONAL DAMAGES doubles what your votes are worth', () => {
    const at = withCard('damages')
    all(at)
    until(at, 'voting')
    votes(at, { bob: 'ann', cat: 'bob' })
    expect(earned(at.trial!, 'ann')).toBe(2)
    expect(earned(at.trial!, 'bob')).toBe(1)
  })
  test('SECOND OPINION takes two excuses, and both count', () => {
    const at = withCard('twice')
    handIn(at, 'ann', ['one', 'two', 'three'])
    handIn(at, 'bob', ['b', 'and another'])
    handIn(at, 'cat', ['c'])
    expect(at.trial!.excuses).toHaveLength(4)
    until(at, 'voting')
    const [one, two] = at.trial!.excuses.flatMap((excuse, index) => (excuse.by === 'ann' ? [index] : []))
    expect(vote(at, 'ann', two)).toBe(false)
    vote(at, 'bob', one)
    vote(at, 'cat', two)
    until(at, 'verdict')
    expect(personOf(at, 'ann')!.score).toBe(3)
    expect(personOf(at, 'ann')!.hand).toEqual([])
  })
  test('DOCTOR’S NOTE makes everybody wait for you, and only you may write', () => {
    const at = withCard('note')
    handIn(at, 'bob', ['b'])
    wait(at, TIMES.writing + 3)
    expect(at.phase).toBe('writing')
    expect(at.trial!.late).toBe(true)
    expect(handIn(at, 'cat', ['too late'])).toBe(false)
    expect(handIn(at, 'ann', ['the doctor says so'])).toBe(true)
    wait(at, 1.2)
    expect(at.phase).toBe('reading')
    // Extra time is over when it is over: the tissues still work at the vote.
    personOf(at, 'cat')!.hand = ['tissues']
    until(at, 'voting')
    expect(play(at, 'cat', 'tissues')).toBe(true)
    // And it is no use to somebody who was in time.
    const early = withCard('note')
    handIn(early, 'ann', ['quick'])
    wait(early, TIMES.writing + 2)
    expect(early.phase).toBe('reading')
  })
  test('OBJECTION! cuts off whoever is in the lead', () => {
    const long = 'x'.repeat(LETTERS + 20)
    const at = withCard('gag', (at) => {
      personOf(at, 'bob')!.score = 4
      personOf(at, 'cat')!.score = 9
      until(at, 'writing')
      handIn(at, 'cat', [long])
      expect(at.trial!.excuses[0].text).toHaveLength(LETTERS)
    })
    expect(at.trial!.excuses[0].text).toHaveLength(GAGGED)
    expect(lettersFor(at, 'cat')).toBe(GAGGED)
    handIn(at, 'cat', [long])
    expect(at.trial!.excuses[0].text).toHaveLength(GAGGED)
    // With nobody in the lead there is nobody to object to.
    const even = court(abc)
    personOf(even, 'ann')!.hand = ['gag']
    until(even, 'writing')
    expect(canPlay(even, 'ann', 'gag')).toBe(false)
  })
  test('A LAWYER, SORT OF is a card like the others to the rules', () => {
    expect(withCard('lawyer').trial!.plays).toEqual([{ by: 'ann', card: 'lawyer', at: '' }])
    expect(OPENERS.length).toBeGreaterThan(20)
  })
})

describe('people coming and going', () => {
  test('somebody who leaves is not waited for, keeps their points, and is not skipped for good', () => {
    const at = court([...abc, 'dan'])
    until(at, 'writing')
    personOf(at, 'dan')!.score = 5
    leave(at, 'dan')
    for (const id of abc) handIn(at, id, [id])
    wait(at, 1.2)
    expect(at.phase).toBe('reading')
    enter(at, 'dan', 'DAN')
    expect(personOf(at, 'dan')).toMatchObject({ score: 5, here: true, seated: true })
  })

  test('somebody new watches this case, plays the next, and stands trial once', () => {
    const at = court(abc)
    until(at, 'writing')
    enter(at, 'eve', 'EVE')
    expect(handIn(at, 'eve', ['me too'])).toBe(false)
    all(at)
    wait(at, 1.2)
    expect(at.phase).toBe('reading')
    until(at, 'verdict')
    until(at, 'charge')
    expect(personOf(at, 'eve')).toMatchObject({ seated: true, accused: 1 })
    until(at, 'done')
    expect(personOf(at, 'eve')!.accused).toBe(2)
  })

  test('with two left it waits after the verdict, and can be closed', () => {
    const at = court(abc)
    until(at, 'verdict')
    expect(adjourn(at)).toBe(false)
    leave(at, 'cat')
    wait(at, 60)
    expect(at.phase).toBe('verdict')
    expect(adjourn(at)).toBe(true)
    expect(begin(at)).toBe(false)
    enter(at, 'cat', 'CAT')
    expect(begin(at)).toBe(true)
    expect(at.people.every((one) => one.score === 0)).toBe(true)
  })

  test('a ninth person takes only the chair of somebody who is gone', () => {
    const at = court(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])
    enter(at, 'i', 'I')
    expect(personOf(at, 'i')).toBeNull()
    leave(at, 'h')
    enter(at, 'i', 'I')
    expect(personOf(at, 'i')).toBeNull()
    personOf(at, 'h')!.seated = false
    enter(at, 'i', 'I')
    expect(personOf(at, 'i')).not.toBeNull()
    expect(ranking(at)).toHaveLength(8)
  })
})

describe('what people type', () => {
  test('is one line, cut to length, without tricks', () => {
    expect(clean('  hello \n\n there\u202e ', 99)).toBe('hello there')
    expect(clean('a\u200bb\u0000c', 99)).toBe('abc')
    expect(clean('😀😀😀', 2)).toBe('😀😀')
    expect(clean('e' + '\u0301'.repeat(40), 99).length).toBe(3)
    expect(clean('<b>hi</b>', 99)).toBe('<b>hi</b>')
    expect(clean('Не я!', 99)).toBe('Не я!')
    expect(clean('👩‍🚀', 99)).toBe('👩‍🚀')
  })
})

describe('the books', () => {
  test('have plenty of charges, all different, that fit the sentence they are put in', () => {
    expect(CRIMES.length).toBeGreaterThanOrEqual(60)
    expect(new Set(CRIMES.map((one) => one.crime)).size).toBe(CRIMES.length)
    for (const { crime, evidence } of CRIMES) {
      expect(crime).toMatch(/^[a-z“]\S*ing\b/)
      expect(crime).not.toMatch(/\.$/)
      expect(crime.length).toBeLessThan(95)
      expect(evidence).toMatch(/[.”]$/)
      expect(evidence.length).toBeLessThan(75)
    }
    expect(new Set(SENTENCES).size).toBe(SENTENCES.length)
  })
})
