import { playersOf, type XpDocument } from '@kxb/xp'
import type { HostCapability } from '@kxb/xp/host'

/**
 * Can one person play this with nobody else and nothing behind it?
 *
 * The door to `/t/<slug>/play/<ref>`, which opens a level with no room: no
 * channel, no arbiter, nothing kept. So a level that asks for any of those would
 * open on "not here", and one made for two would open on an empty court - and
 * the place to find that out is before a button is drawn.
 *
 * Who you are is the one thing the page can give, but only to a level. A
 * cartridge that asks for anything at all is handed its host by a *room* - see
 * `framed.tsx` - so for those the answer is asking for nothing.
 */
export function playableAlone(
  level: { framed: boolean; players: { min: number } },
  needs: readonly HostCapability[],
): boolean {
  if (level.players.min > 1) return false
  return level.framed ? needs.length === 0 : needs.every((need) => need === 'identity')
}

/**
 * Can a stranger play it, straight from the shop front?
 *
 * Stricter than `playableAlone` by one thing: a member's page can say who is
 * playing and the public one cannot, so here a level has to ask for nothing at
 * all. Read off the document rather than off a list, so a game becomes playable
 * there by being that kind of game.
 */
export function playableByAnyone(document: XpDocument): boolean {
  const needs = document.backend?.needs ?? []
  const players = document.rules ? playersOf(document.rules) : { min: 1 }
  return needs.length === 0 && playableAlone({ framed: document.frame !== undefined, players }, needs)
}
