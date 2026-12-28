import { MAX_DECLARED_PLAYERS } from '@kxb/xp'
import { fill } from '@/app/i18n/fill'
import type { RailDict } from '@/app/i18n/rail'
import type { PlayableXp } from '@/domain/xps/playable'

/**
 * What the document itself knows, in one line.
 *
 * Its own file because the picker draws it twice, on a row and on a card. Every
 * clause is conditional: a summary that guessed would be describing a level
 * rather than reading one.
 */
export function describeRules(xp: PlayableXp, words: RailDict['shelf']['rules']): string {
  // The preset is a word out of `@kxb/xp` and stays as it is, exactly as the
  // wizard's own summary leaves it.
  const parts: string[] = [xp.preset]
  if (xp.sides !== null) parts.push(words.sides[xp.sides])
  if (xp.scoreLimit !== null) parts.push(fill(words.firstTo, { n: xp.scoreLimit }))
  if (xp.timeLimit !== null) {
    parts.push(fill(words.minutes, { n: Math.round(xp.timeLimit / 60) }))
  }

  const { min, max } = xp.players
  if (max < MAX_DECLARED_PLAYERS || min > 1) {
    parts.push(
      min === max
        ? fill(words.players, { n: max })
        : fill(words.playersRange, { min, max }),
    )
  }

  return parts.join(' · ')
}
