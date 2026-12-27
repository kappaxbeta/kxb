import { PACKS, type Pack } from '@kxb/xp/packs'

/** A folder of models this install does not have. */
export interface MissingArt {
  /** Where the files belong, from the repository root. */
  dir: string
  /** The kit that goes there, when it is one the pack table knows. */
  pack: Pack | null
}

/**
 * Whether a crash is really a model that is not on disk, and whose it is.
 *
 * Read out of the message because that is all there is: R3F wraps whatever its
 * loader said in a new `Error`, and the response underneath does not survive.
 *
 * Only a 404. A dropped connection fails with the same opening words and is a
 * different thing - the file exists, and `error.tsx` already holds the page and
 * tries again. Telling that person to go and download an art kit would be wrong.
 */
export function missingArt(error: unknown): MissingArt | null {
  const message = error instanceof Error ? error.message : ''
  if (!/responded with 404\b/.test(message)) return null

  const url = /Could not load (\S+?):? /.exec(message)?.[1]
  if (!url || !/\.(glb|gltf|bin|png)$/i.test(url)) return null

  const file = url.replace(/^https?:\/\/[^/]+/, '')
  const pack = Object.values(PACKS).find((one) => file.startsWith(`${one.path}/`)) ?? null
  const folder = pack?.path ?? file.slice(0, file.lastIndexOf('/'))
  return { dir: `public${folder}`, pack }
}
