'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { usePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { Cover } from './cover'
import { Desk } from './desk'
import { padSheets } from './gamepad'
import { giveHands } from './hands'
import { Hud } from './hud'
import styles from './stage.module.css'

/**
 * Kappa Digital: a village inside a computer nobody ever switched off.
 *
 * This file is only assembly. The village is ../village and the picture
 * ../scene. ./desk holds both while it is played, ./hands are the fingers, and
 * ./cover and ./hud are the two screens.
 */
export interface KappaDigitalProps {
  /** Where the village is kept, and whose it is. Absent, this browser keeps it. */
  host?: XpHost
  /** The island on the first cover. Hand one in wherever this is drawn on a server first. */
  seed: number
  /** The address that opens the invitation with this code. Absent, the code itself is passed on. */
  linkTo?: (code: string) => string
  /** Draws an address as something a phone can scan. */
  scan?: (link: string) => ReactNode
  /** An invitation somebody came in with. */
  visit?: string
}

export function KappaDigital({ host, seed, linkTo, scan, visit }: KappaDigitalProps) {
  const [desk] = useState(() => new Desk(host, seed))
  const stage = useRef<HTMLDivElement>(null)
  const stick = useRef<HTMLDivElement>(null)
  const desktop = useSyncExternalStore(desk.subscribe, desk.read, desk.read)
  const [lost, setLost] = useState(false)
  const [pads] = useState(() => padSheets(desk))
  usePad(desktop.held ? pads.workshop : pads.village)

  useEffect(() => {
    if (!stage.current || !stick.current) return
    try {
      const shut = desk.open(stage.current)
      const letGo = giveHands(stage.current, desk, stick.current)
      return () => {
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
    const hidden = () => document.visibilityState === 'hidden' && desk.leave()
    window.addEventListener('pagehide', gone)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', gone)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [desk])

  return (
    <div className={styles.frame}>
      <div ref={stage} className={styles.stage} data-stage />
      <div ref={stick} className={styles.stick} aria-hidden="true" />
      {lost && (
        <p className={styles.lost} role="alert">
          {t('This browser cannot draw in 3D, and this village is only that.')}
        </p>
      )}
      {desktop.screen === 'village' ? <Hud desk={desk} desktop={desktop} linkTo={linkTo} scan={scan} visit={visit} /> : <Cover desk={desk} desktop={desktop} visit={visit} />}
    </div>
  )
}
