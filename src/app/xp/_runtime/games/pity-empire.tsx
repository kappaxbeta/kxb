'use client'

import type { FrameProps } from '@kxb/xp'
import { PityEmpire } from '@kxb/pity-empire'

/**
 * Pity Empire, wearing the platform's frame contract.
 *
 * It takes the host and nothing else. The room it was opened in is not the
 * room a war is played in: that one belongs to the save, so two people meet by
 * opening the same war and not by standing in the same place.
 */
export function PityEmpireFrame({ host }: FrameProps) {
  return <PityEmpire host={host} />
}
