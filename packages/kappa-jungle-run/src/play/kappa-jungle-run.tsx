'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { takePad } from '@kxb/gamepad'
import { Cover } from './cover'
import { Desk } from './desk'
import { padSheet } from './gamepad'
import { EndCard } from './end-card'
import { Hud } from './hud'
import { giveHands } from './input'
import { t } from '../german'

/**
 * Kappa Jungle Run: a dragon, twelve colours of him, and a jungle parkour that
 * is grown in front of his feet.
 *
 * This file is only assembly. The parkour is ../course, the run ../run and the
 * picture ../scene. ./desk holds it all together while it is played, ./input
 * is the keys and the thumb, ./sound and ./music the noise, and ./cover, ./hud
 * and ./end-card are the three screens.
 */
export function KappaJungleRun({ started = false }: { started?: boolean }) {
  const [desk] = useState(() => new Desk())
  const stage = useRef<HTMLDivElement>(null)
  const desktop = useSyncExternalStore(desk.subscribe, desk.read, desk.read)
  const [blind, setBlind] = useState(false)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    try {
      const shut = desk.open(element)
      const letGo = giveHands(element, desk)
      const unplug = takePad(padSheet(desk))
      return () => {
        unplug()
        letGo()
        shut()
      }
    } catch {
      // No WebGL at all. Said on the screen, because a black box says nothing.
      const soon = window.setTimeout(() => setBlind(true), 0)
      return () => window.clearTimeout(soon)
    }
  }, [desk])

  useEffect(() => {
    // A browser wants a finger on something before it makes a noise. Any finger will do.
    const wake = () => desk.sounds.wake()
    window.addEventListener('pointerdown', wake, { capture: true })
    window.addEventListener('keydown', wake, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', wake, { capture: true })
      window.removeEventListener('keydown', wake, { capture: true })
    }
  }, [desk])

  // Something outside has said go: a room whose own lobby has already asked.
  useEffect(() => {
    if (started) desk.start()
  }, [started, desk])

  return (
    <div className="relative isolate h-full w-full select-none overflow-hidden bg-[#2f6a4a] font-pixel" style={{ containerType: 'size', WebkitTouchCallout: 'none' }}>
      <div ref={stage} className="absolute inset-0" style={{ touchAction: 'none', WebkitTapHighlightColor: 'transparent' }} data-stage />
      {blind ? (
        <p className="absolute inset-0 grid place-items-center p-8 text-center text-white" role="alert">
          {t('This browser cannot draw in 3D, and this game is mostly that.')}
        </p>
      ) : desktop.screen === 'cover' ? (
        <Cover desk={desk} desktop={desktop} />
      ) : desktop.screen === 'run' ? (
        <Hud desk={desk} desktop={desktop} />
      ) : (
        <EndCard desk={desk} desktop={desktop} />
      )}
    </div>
  )
}
