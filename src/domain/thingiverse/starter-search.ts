import { STARTER_SETS, type Starter, type StarterSet } from '@/domain/thingiverse/starters'

/** A ready-made thing, and the set it came out of. */
export interface FoundStarter {
  set: StarterSet
  starter: Starter
}

/**
 * The ready-made things matching some words, in any order.
 *
 * Over the name, the line that says what it does and the set's own title,
 * because "party couch" and "shooting" are both how somebody asks for a thing
 * without knowing what we called it.
 */
export function searchStarters(query: string, setId?: string | null): FoundStarter[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)

  return STARTER_SETS.filter((set) => !setId || set.id === setId)
    .flatMap((set) => set.things.map((starter) => ({ set, starter })))
    .filter(({ set, starter }) => {
      const text = `${starter.name} ${starter.hint} ${set.title}`.toLowerCase()
      return words.every((word) => text.includes(word))
    })
}
