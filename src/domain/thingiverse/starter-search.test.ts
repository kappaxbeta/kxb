import { describe, expect, test } from 'bun:test'
import { searchStarters } from '@/domain/thingiverse/starter-search'
import { allStarters, STARTER_SETS } from '@/domain/thingiverse/starters'

describe('searching the ready-made things', () => {
  test('an untouched search is all of them', () => {
    expect(searchStarters('')).toHaveLength(allStarters().length)
  })

  test('"party couch" is the chill lounge, whichever way round', () => {
    expect(searchStarters('party couch').map((one) => one.starter.id)).toEqual(['chill-lounge'])
    expect(searchStarters('Couch  party').map((one) => one.starter.id)).toEqual(['chill-lounge'])
  })

  test('a set narrows it to that set', () => {
    for (const set of STARTER_SETS) {
      expect(searchStarters('', set.id).map((one) => one.starter)).toEqual([...set.things])
    }
  })

  test('nothing matching is nothing', () => {
    expect(searchStarters('zzznope')).toEqual([])
  })
})
