import { describe, expect, it } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'

/**
 * The sticker says a game can be played with a gamepad, and says it of every
 * game in the registry. So a new one has to come with a sheet for the pad, and
 * its engine or its screen has to hand that sheet over.
 */
const GAMES = 'src/app/xp/_runtime/games'
const ids = [...readFileSync(`${GAMES}/registry.tsx`, 'utf8').matchAll(/import\('\.\/([\w-]+)'\)/g)].map((found) => found[1])
/** These two are rooms in the product, not packages with screens of their own. */
const ROOMS: Record<string, string> = { 'dream-restaurant': 'src/app/world/cafe/cafe-scene.tsx', 'peepz-world': 'src/app/world/home/home-scene.tsx' }

describe('the gamepad sticker', () => {
  it('is on games that take a pad', () => {
    expect(ids.length).toBeGreaterThan(25)
    for (const id of ids) {
      const room = ROOMS[id]
      if (room) {
        expect(readFileSync(room, 'utf8'), id).toContain('useDeskPad({')
        continue
      }
      const sheets = [`packages/${id}/src/gamepad.ts`, `packages/${id}/src/play/gamepad.ts`].filter((file) => existsSync(file))
      expect(sheets, id).toHaveLength(1)
      const beside = sheets[0].replace(/gamepad\.ts$/, '')
      const files = [...new Bun.Glob('*.{ts,tsx}').scanSync(beside)].map((file) => readFileSync(beside + file, 'utf8'))
      expect(files.some((text) => /(usePad|takePad)\(/.test(text) && text.includes("from './gamepad'")), id).toBe(true)
    }
  })
})
