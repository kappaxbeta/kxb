'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { takePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { freshSeed } from '../sim'
import { Cover } from './cover'
import { Desk } from './desk'
import { padSheet } from './gamepad'
import { giveHands } from './hands'
import { Hud } from './hud'

/**
 * Pity Empire: a stronghold with the lights on.
 *
 * This file is only assembly. The war is ../sim, the lords ../lords, two people
 * on one war ../net and the picture ../scene. ./desk holds the war while it is
 * played, ./hands are the fingers, and ./cover and ./hud are the two screens.
 */
export type PityEmpireProps = {
  /** Saves, who you are, and a wire to a second player. Absent, there is one player and only files to save to. */
  host?: XpHost
  /** The galaxy on the first cover. Hand one in wherever this is drawn on a server first. */
  seed?: number
}

export function PityEmpire({ host, seed }: PityEmpireProps) {
  const [desk] = useState(() => new Desk(host, seed ?? freshSeed()))
  const stage = useRef<HTMLDivElement>(null)
  const desktop = useSyncExternalStore(desk.subscribe, desk.read, desk.read)
  const [lost, setLost] = useState(false)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    let shut: (() => void) | undefined
    let let_go: (() => void) | undefined
    let unplug: (() => void) | undefined
    try {
      shut = desk.open(element)
      let_go = giveHands(element, desk)
      unplug = takePad(padSheet(desk, element))
    } catch {
      // No WebGL at all. Said on the screen, because a black box says nothing.
      const soon = window.setTimeout(() => setLost(true), 0)
      return () => window.clearTimeout(soon)
    }
    return () => {
      unplug?.()
      let_go?.()
      shut?.()
    }
  }, [desk])
  useEffect(() => {
    const gone = () => desk.close()
    window.addEventListener('pagehide', gone)
    return () => window.removeEventListener('pagehide', gone)
  }, [desk])

  const war = desktop.view.ui.screen === 'war'
  return (
    // A size container: in a room this is a panel, not the window, and the screens measure themselves against it.
    <div className="relative isolate h-full w-full select-none overflow-hidden bg-[#07031f] text-white" style={{ containerType: 'size', WebkitTouchCallout: 'none' }}>
      <div ref={stage} className="absolute inset-0" style={{ touchAction: 'none' }} data-stage />
      {lost && (
        <p className="absolute inset-0 grid place-items-center p-8 text-center" role="alert">
          {t('This browser cannot draw in 3D, and this game is mostly that.')}
        </p>
      )}
      {war ? <Hud desktop={desktop} desk={desk} /> : <Cover desktop={desktop} desk={desk} />}
    </div>
  )
}
