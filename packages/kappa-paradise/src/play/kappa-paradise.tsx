'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { takePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { freshSeed } from '../village'
import { Cover } from './cover'
import { Desk } from './desk'
import { padSheet } from './gamepad'
import { giveHands } from './hands'
import { Hud } from './hud'
import styles from './stage.module.css'

/**
 * Kappa Paradise: a village of your own.
 *
 * This file is only assembly. The village is ../village and the picture
 * ../scene. ./desk holds a visit together, ./hands are the thumb and the keys,
 * ./keep is where the village goes between visits, and ./cover and ./hud are
 * the two screens.
 */
export type KappaParadiseProps = {
  /** Where the village is saved. Absent, it is kept in this browser. */
  host?: XpHost
  /** The land behind the first cover. Hand one in wherever this is drawn on a server first. */
  seed?: number
}

export function KappaParadise({ host, seed }: KappaParadiseProps) {
  const [desk] = useState(() => new Desk(host, seed ?? freshSeed()))
  const stage = useRef<HTMLDivElement>(null)
  const desktop = useSyncExternalStore(desk.subscribe, desk.read, desk.read)
  const [blind, setBlind] = useState(false)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    let shut: (() => void) | undefined
    let letGo: (() => void) | undefined
    let unplug: (() => void) | undefined
    try {
      shut = desk.open(element)
      letGo = giveHands(element, desk)
      unplug = takePad(padSheet(desk))
    } catch {
      // No WebGL at all. Said on the screen, because a blank box says nothing.
      const soon = window.setTimeout(() => setBlind(true), 0)
      return () => window.clearTimeout(soon)
    }
    return () => {
      unplug?.()
      letGo?.()
      shut?.()
    }
  }, [desk])
  useEffect(() => {
    const gone = () => desk.leave()
    const hidden = () => document.visibilityState === 'hidden' && desk.leave()
    window.addEventListener('pagehide', gone)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', gone)
      document.removeEventListener('visibilitychange', hidden)
      desk.close()
    }
  }, [desk])

  return (
    // A size container: in a room this is a panel, not the window, and the screens measure themselves against it.
    <div className={styles.frame} style={{ containerType: 'size', WebkitTouchCallout: 'none' }}>
      <div ref={stage} className={styles.stage} data-stage data-ready={desktop.ready || undefined} />
      {blind ? (
        <p className={styles.blind} role="alert">
          This browser cannot draw in 3D, and this game is mostly that.
        </p>
      ) : desktop.screen === 'village' && desktop.hud ? (
        <Hud hud={desktop.hud} desk={desk} />
      ) : desktop.screen === 'cover' ? (
        <Cover desktop={desktop} desk={desk} />
      ) : null}
    </div>
  )
}
