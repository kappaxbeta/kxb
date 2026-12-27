'use client'

import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { openSession } from '../net'
import { newStage, Scene } from '../scene'
import { freshSeed } from '../track'

/**
 * Pity Racer going round by itself, for a shop window.
 *
 * The game's own scene with nobody at the wheel: no cover, no HUD, no sound. It
 * runs only while it is on screen, and not at all for anybody who asked for
 * less motion: they get the poster, which also stands under the canvas until
 * the first frame.
 */
const ignore = () => () => {}
const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function RacerPreview({ poster, label }: { poster?: string; label: string }) {
  const root = useRef<HTMLDivElement>(null)
  const [stage] = useState(() => newStage(openSession({ seed: freshSeed(), demo: true })))
  const [running, setRunning] = useState(false)
  const still = useSyncExternalStore(ignore, prefersStill, () => true)

  useEffect(() => {
    const element = root.current
    if (!element || still) return
    const seen = new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting))
    seen.observe(element)
    return () => seen.disconnect()
  }, [still])

  return (
    <div ref={root} role="img" aria-label={label} className="relative h-full w-full overflow-hidden bg-[#04021a]">
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {!still && (
        <div className="absolute inset-0">
          <Canvas flat frameloop={running ? 'always' : 'never'} dpr={[1, 1.25]} camera={{ position: [0, 40, 60], fov: 60, near: 0.3, far: 4000 }} gl={{ antialias: false }}>
            <Scene stage={stage} />
          </Canvas>
        </div>
      )}
    </div>
  )
}
