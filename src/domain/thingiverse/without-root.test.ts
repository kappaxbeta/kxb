import { describe, expect, test } from 'bun:test'
import { blueprintProblems, freshPart, freshSpec } from '@/domain/thingiverse/blueprint'
import { allStarters } from '@/domain/thingiverse/starters'
import { withoutRoot } from '@/domain/thingiverse/without-root'

describe('taking the main piece off', () => {
  test('the only piece leaves nothing', () => {
    expect(withoutRoot(freshSpec('bb10/crate'))).toBeNull()
  })

  test('a piece added to the starting crate becomes the thing', () => {
    const spec = { ...freshSpec('bb10/crate'), parts: [freshPart('park/fountain')] }
    const left = withoutRoot(spec)
    expect(left?.model).toBe('park/fountain')
    expect(left?.parts).toEqual([])
  })

  test('the chill lounge keeps its couches and seats where they were', () => {
    const lounge = allStarters().find((one) => one.id === 'chill-lounge')!.spec
    const left = withoutRoot(lounge)!

    // The straight couch stands at the origin, and the other is still five away.
    expect(left.model).toBe('xp:furniture/couch_pillows')
    expect(left.parts).toHaveLength(1)
    expect(left.parts![0].at).toEqual({ x: 0, y: 0, z: 5 })
    expect(left.parts![0].turn).toBe(2)
    expect(left.use!.seats[0]).toEqual({ x: -0.5, y: 0.5, z: 0.3 })
    expect(blueprintProblems(left)).toEqual([])
  })
})
