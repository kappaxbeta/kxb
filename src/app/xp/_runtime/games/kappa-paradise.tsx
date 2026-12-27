'use client'

import type { FrameProps } from '@kxb/xp'
import { KappaParadise } from '@kxb/kappa-paradise'

/**
 * Kappa Paradise, wearing the platform's frame contract.
 *
 * It takes the host and nothing else, and of the host only `saves`. A village
 * belongs to whoever lives in it, not to the room it happened to be opened in,
 * so the same one is there from the shelf, from a space and from its own page.
 */
export function KappaParadiseFrame({ host }: FrameProps) {
  return <KappaParadise host={host} />
}
