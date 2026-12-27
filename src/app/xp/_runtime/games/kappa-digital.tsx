'use client'

import { useState } from 'react'
import type { FrameProps } from '@kxb/xp'
import { KappaDigital } from '@kxb/kappa-digital'
import { scanVillage, villageLink } from './village-invite'

/**
 * Kappa Digital, wearing the platform's frame contract.
 *
 * It takes the host and nothing else. The room it was opened in is not where a
 * village is: visitors come in through an invitation of its own, which is a
 * secret, and a level's address is not.
 */
export function KappaDigitalFrame({ host }: FrameProps) {
  // Only ever drawn in a browser, so there is no server to agree with about which island is on the cover.
  const [seed] = useState(() => Math.floor(Math.random() * 0xffffffff) + 1)
  return <KappaDigital host={host} seed={seed} linkTo={villageLink} scan={scanVillage} />
}
