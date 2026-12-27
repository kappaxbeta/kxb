import { describe, expect, test } from 'bun:test'
import { CATALOGUE } from '@kxb/xp/catalogue'
import { KAYKIT_CAST } from './kaykit-cast'
import { isStudioLook, STUDIO_CAST_GROUPS } from './scene'

const PACKS = ['adventurers', 'kappa', 'skeletons', 'mystery']

describe("Kay's cast in the studio", () => {
  const shipped = CATALOGUE.filter((entry) => PACKS.includes(entry.packId)).map((entry) => entry.id)

  test('every body and every paint can be cast', () => {
    expect(shipped.filter((id) => !isStudioLook(id))).toEqual([])
  })

  test('nothing is listed that is not a file', () => {
    expect(KAYKIT_CAST.filter((id) => !shipped.includes(id))).toEqual([])
  })

  test('each one is in exactly one group of the picker', () => {
    const offered = STUDIO_CAST_GROUPS.flatMap((group) => group.models)
    expect(offered).toHaveLength(new Set(offered).size)
    expect(shipped.filter((id) => !offered.includes(id))).toEqual([])
  })
})
