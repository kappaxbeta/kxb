'use client'

import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { openSession } from '../net'
import { newStage, Scene } from '../scene'
import { freshSeed } from '../world'

/**
 * Pity Shooter playing by itself, for a shop window.
 *
 * The game's own scene with nobody at the controls: bots fighting over a fresh
 * island while the camera walks round it. No cover, no HUD and no sound. Same
 * shape as the other Pity previews, so the band at the top of the store can
 * take any of them.
 *
 * It only runs while it is on screen, and not at all for anybody who asked for
 * less motion: they get the poster, which also stands under the canvas until
 * the first frame.
 */
const ignore = () => () => {}
const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function ShooterPreview({ poster, label }: { poster?: string; label: string }) {
  const root = useRef<HTMLDivElement>(null)
  const [stage] = useState(() => newStage(openSession({ seed: freshSeed() })))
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
    <div ref={root} role="img" aria-label={label} className="relative h-full w-full overflow-hidden bg-[#03020c]">
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {!still && (
        <div className="absolute inset-0">
          <Canvas
            frameloop={running ? 'always' : 'never'}
            dpr={[1, 1.25]}
            camera={{ position: [0, 26, 40], fov: 58, near: 0.05, far: 1200 }}
            gl={{ antialias: false }}
          >
            <Scene stage={stage} />
          </Canvas>
        </div>
      )}
    </div>
  )
}
