import 'server-only'
import { existsSync } from 'node:fs'
import path from 'node:path'

/**
 * Is this character's art in this copy of the project?
 *
 * The shelf knows about every character upstream sells, and this repository
 * ships only some of them: the rest are their artists' to hand out, see
 * docs/assets.md. Without this the shop would sell somebody nobody can see.
 * Put the file in its folder and restart, and the character is on the shelf.
 */
const seen = new Map<string, boolean>()

export function hasArt(skinId: string): boolean {
  const known = seen.get(skinId)
  if (known !== undefined) return known
  const here = existsSync(path.join(process.cwd(), 'public/xp/packs', `${skinId}.glb`))
  seen.set(skinId, here)
  return here
}
