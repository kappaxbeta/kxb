'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { takePad } from '@kxb/gamepad'
import { Cover } from './cover'
import { Desk } from './desk'
import { padSheet } from './gamepad'
import { giveHands } from './hands'
import { Hud } from './hud'
import { giveKeys } from './keys'
import styles from './stage.module.css'
import { t } from '../german'

/**
 * Pity Dungeon: tiny rooms, one at a time, and everybody you have been so far.
 *
 * This file is only assembly. The game is ../rules, whole and with no screen
 * attached; the picture is ../scene. ./desk stands between them while it is
 * played, ./hands and ./keys are the fingers, and ./cover and ./hud the two
 * screens.
 */
export type PityDungeonProps = {
  /** The room behind the first cover. Decided by whoever draws this first. */
  seed: number
}

export function PityDungeon({ seed }: PityDungeonProps) {
  const [desk] = useState(() => new Desk(seed))
  const stage = useRef<HTMLDivElement>(null)
  const view = useSyncExternalStore(desk.subscribe, desk.read, desk.blank)
  const [blind, setBlind] = useState(false)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    try {
      const shut = desk.open(element)
      const letGo = giveHands(element, desk)
      const dropKeys = giveKeys(desk)
      const unplug = takePad(padSheet(desk))
      return () => {
        unplug()
        dropKeys()
        letGo()
        shut()
      }
    } catch {
      // No WebGL at all. Said on the screen, because a black box says nothing.
      const soon = window.setTimeout(() => setBlind(true), 0)
      return () => window.clearTimeout(soon)
    }
  }, [desk])

  return (
    // A size container: in a room this is a panel, not the window, and the screens measure themselves against it.
    <div className="relative isolate h-full w-full select-none overflow-hidden bg-[#140a3a] text-white" style={{ containerType: 'size', WebkitTouchCallout: 'none' }}>
      <div ref={stage} className={`${styles.stage} font-pixel`} data-stage />
      {blind && (
        <p className="absolute inset-0 grid place-items-center p-8 text-center" role="alert">
          {t('This browser cannot draw in 3D, and this game is mostly that.')}
        </p>
      )}
      {!blind && (view.screen === 'play' ? <Hud view={view} desk={desk} /> : <Cover view={view} desk={desk} />)}
    </div>
  )
}
