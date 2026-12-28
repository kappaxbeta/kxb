import { CROWD, JUNK } from './extra'
import type { Face, Kind } from './face'
import { PITY } from './pity'
import { PLAIN } from './plain'
import { STARTER } from './starter'
import { t } from '../german'

export * from './face'
export { STARTING_DECK } from './starter'

export const FACES: readonly Face[] = [...STARTER, ...PLAIN, ...PITY, ...CROWD, ...JUNK]

const byId = new Map(FACES.map((face) => [face.id, face]))

/** Throws on an unknown id: a deck naming a card that is not there is a bug, or an old save. */
export function faceOf(id: string): Face {
  const face = byId.get(id)
  if (!face) throw new Error(`no card called ${id}`)
  return face
}

/** What it is called, in the reader's language. */
export const nameOf = (id: string): string => t.any(faceOf(id).name)

export const isFace = (id: string) => byId.has(id)
export const ofKind = (kind: Kind) => FACES.filter((face) => face.kind === kind)
export const isPity = (kind: Kind) => kind === 'sorry' || kind === 'so-sorry' || kind === 'heartbroken'
