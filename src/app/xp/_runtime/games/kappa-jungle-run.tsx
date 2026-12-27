'use client'

import type { FrameProps } from '@kxb/xp'
import { KappaJungleRun } from '@kxb/kappa-jungle-run'

/**
 * Kappa Jungle Run, wearing the platform's frame contract.
 *
 * It takes next to none of it: one player, no wire, and the best distance
 * lives in the browser. Only `started: true` is acted on, Pity Tower's
 * decision again - otherwise the game's own cover, where the colour is
 * chosen, is the lobby.
 */
export function KappaJungleRunFrame({ started }: FrameProps) {
  return <KappaJungleRun started={started === true} />
}
