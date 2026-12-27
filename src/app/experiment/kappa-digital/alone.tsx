'use client'

import { useState } from 'react'
import { KappaDigital } from '@kxb/kappa-digital'
import { personalHost } from '@/app/xp/_hosts/personal'
import { scanVillage, villageLink } from '@/app/xp/_runtime/games/village-invite'

/**
 * Kappa Digital on a page of its own, with the same host the Arcade gives it: a
 * village is kept with the account when there is one and in this browser when
 * not. This is also where an invitation leads, with or without an account.
 */
export function Alone({ seed, visit }: { seed: number; visit?: string }) {
  const [host] = useState(() => (typeof window === 'undefined' ? undefined : personalHost('kappa-digital')))
  return <KappaDigital host={host} seed={seed} linkTo={villageLink} scan={scanVillage} visit={visit} />
}
