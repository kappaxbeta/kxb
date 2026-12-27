'use client'

import { useState } from 'react'
import { PityEmpire } from '@kxb/pity-empire'
import { personalHost } from '@/app/xp/_hosts/personal'

/**
 * Pity Empire on a page of its own, with the same host the Arcade gives it: a war
 * is kept with the account when there is one and in this browser when not, and
 * a second player comes in through a save.
 */
export function Alone({ seed }: { seed: number }) {
  const [host] = useState(() => (typeof window === 'undefined' ? undefined : personalHost('pity-empire')))
  return <PityEmpire host={host} seed={seed} />
}
