'use client'

import { useEffect, useState } from 'react'
import type { XpPersistence } from '@kxb/xp/host'

const KEY = 'pity:best'

/**
 * The best score there has been, wherever this host keeps things.
 *
 * A host with no storage still gets a best for as long as the page is open.
 */
export function useBest(store: XpPersistence | undefined, score: number, over: boolean): number {
  const [kept, setKept] = useState(0)

  useEffect(() => {
    let alive = true
    void store?.get(KEY).then((value) => {
      if (alive && typeof value === 'number') setKept((now) => Math.max(now, value))
    })
    return () => {
      alive = false
    }
  }, [store])

  const best = Math.max(kept, score)

  useEffect(() => {
    if (!over || score === 0 || score < kept) return
    void store?.put(KEY, score)
  }, [store, over, score, kept])

  // Adjusted during render rather than in the effect: the next run starts at
  // zero, and the best has to have been remembered by then.
  if (over && best > kept) setKept(best)

  return best
}
