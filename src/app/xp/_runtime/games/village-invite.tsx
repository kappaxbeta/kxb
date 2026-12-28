'use client'

import { t } from './german'
import type { ReactNode } from 'react'
import { encodeQr, qrPath } from '@/domain/nearby/qr'

/**
 * An invitation into somebody's Kappa Digital village, as an address and as a
 * picture of one.
 *
 * Always the game's own page, wherever the invitation was made: it needs no
 * space, no level and no account, which is what a stranger with a phone in
 * their hand has.
 */
export const villageLink = (code: string): string => `${window.location.origin}/experiment/kappa-digital?visit=${code}`

/** Modules of white all round, without which a camera cannot find the edge. */
const QUIET = 4
export function scanVillage(link: string): ReactNode {
  const code = encodeQr(link)
  const span = code.size + QUIET * 2
  return (
    <svg viewBox={`${-QUIET} ${-QUIET} ${span} ${span}`} shapeRendering="crispEdges" role="img" aria-label={t('Scan to visit this village')}>
      <rect x={-QUIET} y={-QUIET} width={span} height={span} fill="#fff" />
      <path d={qrPath(code)} fill="#000" />
    </svg>
  )
}
