'use client'

import { useGLTF } from '@react-three/drei'
import { useEffect } from 'react'
import { modelUrlFor } from '@/domain/thingiverse/models'
import type { ThingView } from '@/domain/thingiverse/queries'

/**
 * Fetch what every thing here can turn into, before it does.
 *
 * A state swaps the model, and a model nobody has fetched draws nothing until it
 * lands - so the first rocket lit in a room was a gap where a rocket had been,
 * and was back on the ground before its own flight had downloaded.
 */
export function useStatePreload(things: readonly ThingView[]): void {
  useEffect(() => {
    const models = things.flatMap(
      (thing) => thing.blueprint?.spec.states?.states.map((state) => state.model) ?? [],
    )
    for (const model of new Set(models)) {
      const url = model && modelUrlFor(model)
      if (url) useGLTF.preload(url)
    }
  }, [things])
}
