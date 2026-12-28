'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { XpHost } from '@kxb/xp/host'
import { t } from '../german'
import { Cover } from './cover'
import { Crew } from './crew'
import { EndCard } from './end-card'
import { Hud } from './hud'
import styles from './stage.module.css'

/**
 * Pity Heist: two to four people, one museum, one night.
 *
 * This file is only assembly. The museum is ../night, what may happen in it
 * ../rules, four people agreeing about it ../net and the picture ../scene.
 * ./crew holds all of that together while it is played, ./hands are the
 * thumbs, and ./cover, ./hud and ./end-card are the three screens.
 */
export type PityHeistProps = {
  /** The museum on the cover, and the first night. Decided by whoever draws this first. */
  seed: number
  /** Who you are and how to reach the others. Without it there is only the cover: this is not a game for one. */
  host?: XpHost | null
  topic?: string
  /** A link that brings somebody into this room, if there is one to give out. */
  invite?: string | null
  /** Opens a room, where that is possible and this is not already one. */
  onTogether?: () => void
  /** Something the page around the game needs said on the cover. */
  notice?: string | null
  /** Something outside has said go: begin as soon as there are two of you. */
  started?: boolean
}

export function PityHeist({ seed, host = null, topic = '', invite = null, onTogether, notice = null, started = false }: PityHeistProps) {
  const [crew] = useState(() => new Crew(host, topic, seed))
  const stage = useRef<HTMLDivElement>(null)
  const desktop = useSyncExternalStore(crew.subscribe, crew.read, crew.read)
  const [blind, setBlind] = useState(false)

  useEffect(() => {
    const element = stage.current
    if (!element) return
    try {
      return crew.open(element)
    } catch {
      // No WebGL at all. Said on the screen, because a black box says nothing.
      const soon = window.setTimeout(() => setBlind(true), 0)
      return () => window.clearTimeout(soon)
    }
  }, [crew])
  useEffect(() => {
    if (started) crew.begin()
  }, [crew, started])
  useEffect(() => {
    const gone = () => crew.hangUp()
    window.addEventListener('pagehide', gone)
    return () => window.removeEventListener('pagehide', gone)
  }, [crew])

  const { view } = desktop
  return (
    // A size container: in a room this is a panel, not the window, and the screens measure themselves against it.
    <div className="relative isolate h-full w-full select-none overflow-hidden bg-[#05031a] text-white" style={{ containerType: 'size', WebkitTouchCallout: 'none' }}>
      <div ref={stage} className={`${styles.stage} font-pixel`} data-stage data-phase={view?.phase} />
      {blind ? (
        <p className="absolute inset-0 grid place-items-center p-8 text-center" role="alert">
          {t('This browser cannot draw in 3D, and this game is mostly that.')}
        </p>
      ) : view && view.phase !== 'lobby' ? (
        <>
          <Hud desktop={desktop} view={view} crew={crew} />
          {view.phase === 'done' && <EndCard view={view} crew={crew} />}
        </>
      ) : (
        <Cover desktop={desktop} crew={crew} invite={invite} onTogether={onTogether} notice={notice} />
      )}
    </div>
  )
}
