'use client'

import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { HOLO } from './palette'
import { freshSeed } from './random'
import { noButtons } from './runner'
import { Scene } from './scene'
import { newSession } from './session'

/**
 * Pity King playing by itself, for a shop window.
 *
 * The game's own scene in its attract mode - the autopilot climbing, rings
 * rolling, the camera circling the tower - with no cover, no HUD and no
 * sound: a picture that happens to be live. Same shape as Pity Invasion's
 * preview, so a band at the top of the store can take either.
 *
 * It only runs while it is on screen (the frame loop stops when it scrolls
 * away), and not at all for anybody who asked for less motion: they get the
 * poster, which also stands under the canvas until the first frame.
 */
const ignore = () => () => {}
const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function KingPreview({ poster, label }: { poster?: string; label: string }) {
  const root = useRef<HTMLDivElement>(null)
  const [session] = useState(() => newSession(freshSeed()))
  const [buttons] = useState(noButtons)
  const [running, setRunning] = useState(false)
  // Still on the server and for anybody who asked for less motion.
  const still = useSyncExternalStore(ignore, prefersStill, () => true)

  useEffect(() => {
    const element = root.current
    if (!element || still) return
    const seen = new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting))
    seen.observe(element)
    return () => seen.disconnect()
  }, [still])

  return (
    <div
      ref={root}
      role="img"
      aria-label={label}
      className="relative h-full w-full overflow-hidden"
      style={{ background: HOLO.void }}
    >
      {poster && (
        // Under the canvas: what shows before the first frame, and instead of it for reduced motion.
        // eslint-disable-next-line @next/next/no-img-element -- a poster behind a canvas, not content
        <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {!still && (
        <Canvas
          className="!absolute inset-0"
          frameloop={running ? 'always' : 'never'}
          dpr={[1, 1.25]}
          camera={{ position: [0, 8, 30], fov: 44, near: 0.1, far: 2000 }}
          gl={{ antialias: false }}
          style={{ pointerEvents: 'none' }}
        >
          <Scene session={session} buttons={buttons} cover look="3d" />
        </Canvas>
      )}
    </div>
  )
}
