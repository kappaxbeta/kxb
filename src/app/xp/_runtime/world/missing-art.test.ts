import { describe, expect, test } from 'bun:test'
import { missingArt } from './missing-art'

/** What R3F's loader throws, word for word, for a file that is not there. */
const notFound = (path: string) =>
  new Error(
    `Could not load ${path}: fetch for "http://localhost:3000${path}" responded with 404: Not Found`,
  )

describe('a crash that is really a missing art pack', () => {
  test('names the pack, its author and where it goes', () => {
    const missing = missingArt(notFound('/xp/packs/proto/Barrel_A.gltf'))
    expect(missing?.dir).toBe('public/xp/packs/proto')
    expect(missing?.pack?.author).toBe('Kay Lousberg')
    expect(missing?.pack?.source).toContain('https://')
  })

  test('a folder no pack claims is still named', () => {
    expect(missingArt(notFound('/somewhere/else/Cup.glb'))).toEqual({
      dir: 'public/somewhere/else',
      pack: null,
    })
  })

  test('a dropped connection is not missing art', () => {
    expect(missingArt(new Error('Could not load /xp/packs/proto/Barrel_A.gltf: Failed to fetch'))).toBeNull()
  })

  test('nor is anything else that throws', () => {
    expect(missingArt(new Error('x is not a function'))).toBeNull()
    expect(missingArt(undefined)).toBeNull()
  })
})
