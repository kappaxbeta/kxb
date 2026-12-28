'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { takePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { Cover, type Around } from './cover'
import { Desk } from './desk'
import { padSheet } from './gamepad'
import { giveHands } from './hands'
import { Hud } from './hud'

/**
 * Pity Tower: one side builds, the other sends, until the sun comes up.
 *
 * This file is only assembly. The night is ../sim, the computer ../minds, two
 * people on one night ../net and the picture ../scene. ./desk holds it all
 * while it is played, ./hands are the fingers, and ./cover and ./hud are the
 * two screens.
 */
export type PityTowerProps = Around & {
  /** The land on the first cover. */
  seed: number
  /** Who you are and how to reach the other one. Absent, the computer has the other side. */
  host?: XpHost | null
  topic?: string
  /** Something outside has said go: skip the cover's question and begin. */
  started?: boolean
}

export function PityTower({ seed, host = null, topic = '', started = false, ...around }: PityTowerProps) {
  const [desk] = useState(() => new Desk(host, topic, { seed, level: 'mild', side: 0 }, started))
  const stage = useRef<HTMLDivElement>(null)
  const desktop = useSyncExternalStore(desk.subscribe, desk.read, desk.read)
  const [lost, setLost] = useState(false)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    try {
      const shut = desk.open(element)
      const letGo = giveHands(element, desk)
      const unplug = takePad(padSheet(desk, element))
      return () => {
        unplug()
        letGo()
        shut()
      }
    } catch {
      // No WebGL at all. Said on the screen, because a black box says nothing.
      const soon = window.setTimeout(() => setLost(true), 0)
      return () => window.clearTimeout(soon)
    }
  }, [desk])
  useEffect(() => {
    const gone = () => desk.leave()
    // A browser wants a finger on something before it makes a noise. Any finger will do.
    const wake = () => {
      desk.sound.wake()
      if (desk.read().screen === 'night') desk.sound.music(true)
    }
    window.addEventListener('pagehide', gone)
    window.addEventListener('pointerdown', wake, { capture: true })
    return () => {
      window.removeEventListener('pagehide', gone)
      window.removeEventListener('pointerdown', wake, { capture: true })
    }
  }, [desk])

  return (
    // A size container: in a room this is a panel, not the window, and the screens measure themselves against it.
    <div className="relative isolate h-full w-full select-none overflow-hidden bg-[#140a3a] text-white" style={{ containerType: 'size', WebkitTouchCallout: 'none' }}>
      <div ref={stage} className="absolute inset-0" style={{ touchAction: 'none' }} data-stage />
      {lost && (
        <p className="absolute inset-0 grid place-items-center p-8 text-center" role="alert">
          {t('This browser cannot draw in 3D, and this game is mostly that.')}
        </p>
      )}
      {desktop.screen === 'night' ? <Hud desktop={desktop} desk={desk} /> : <Cover desktop={desktop} desk={desk} {...around} />}
    </div>
  )
}
