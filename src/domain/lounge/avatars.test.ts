import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { AVATARS, type AvatarAngle, avatarShotUrl, avatarUrl } from '@/domain/lounge/avatars'

const PUBLIC = path.join(import.meta.dir, '..', '..', '..', 'public')
const LOUNGE = path.join(PUBLIC, 'xo/peeps-3')

/** The community repository ships no model kits, so there is nothing to read there. */
const HAS_PEEPS = existsSync(LOUNGE)

describe.skipIf(!HAS_PEEPS)('the animals somebody can be', () => {
  test('are exactly the animals in the folder', () => {
    const files = readdirSync(LOUNGE).filter((name) => name.endsWith('.glb'))
    expect(AVATARS.map((one) => path.basename(avatarUrl(one))).sort()).toEqual(files.sort())
  })

  test('each have a picture from every angle', () => {
    const angles: AvatarAngle[] = ['front', 'back', 'side', 'low', 'three']
    const missing = AVATARS.flatMap((one) => angles.map((angle) => avatarShotUrl(one, angle))).filter(
      (url) => !existsSync(path.join(PUBLIC, url)),
    )
    expect(missing).toEqual([])
  })

  test('are the same bytes in the lounge and in an XP', () => {
    for (const one of AVATARS) {
      const file = path.basename(avatarUrl(one))
      const games = readFileSync(path.join(PUBLIC, 'xp/packs/peepz-3', file))
      expect({ one, same: games.equals(readFileSync(path.join(LOUNGE, file))) }).toEqual({ one, same: true })
    }
  })
})
