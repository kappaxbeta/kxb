'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { usePad } from '@kxb/gamepad'
import type { XpHost } from '@kxb/xp/host'
import { Backdrop } from '../art/backdrop'
import { ChargeScreen } from './charge-screen'
import { Clerk, type Desk } from './clerk'
import { Cover } from './cover'
import { DoneScreen } from './done-screen'
import styles from './frame.module.css'
import { PeoplePanel } from './people-panel'
import { ReadingScreen } from './reading-screen'
import { TopBar } from './top-bar'
import { useKeyboard } from './use-keyboard'
import { VerdictScreen } from './verdict-screen'
import type { View } from './view'
import { VotingScreen } from './voting-screen'
import { WritingScreen } from './writing-screen'
import { PAD } from './gamepad'

/**
 * Pity Court: three to eight people, one silly charge at a time.
 *
 * This file is only assembly. What can be said in court is ../cases, how a
 * trial goes ../rules, eight people agreeing about it ../net and the marble
 * ../art. In here ./clerk holds all of that together while it is played, and
 * there is one file for each page of a case.
 */
export type PityCourtProps = {
  /** Shuffles the charges. Decided by whoever draws this first. */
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
  /** Something outside has said go: begin as soon as there are three of you. */
  started?: boolean
}

export function PityCourt({ seed, host = null, topic = '', invite = null, onTogether, notice = null, started = false }: PityCourtProps) {
  const [clerk] = useState(() => new Clerk(host, topic, seed))
  const desk = useSyncExternalStore(clerk.subscribe, clerk.read, clerk.read)
  const [people, setPeople] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useKeyboard(root)
  usePad(PAD)

  useEffect(() => clerk.open(), [clerk])
  useEffect(() => {
    if (started) clerk.begin()
  }, [clerk, started])
  useEffect(() => {
    const gone = () => clerk.hangUp()
    window.addEventListener('pagehide', gone)
    return () => window.removeEventListener('pagehide', gone)
  }, [clerk])

  const { view } = desk
  const playing = view !== null && view.phase !== 'lobby'
  return (
    // A size container: in a room this is a panel, not the window, and the screens measure themselves against it.
    <div ref={root} className={`${styles.root} font-pixel`} data-phase={view?.phase ?? 'none'}>
      <Backdrop columns={playing} />
      {playing ? (
        <div className={styles.court}>
          <TopBar view={view} muted={desk.muted} clerk={clerk} onPeople={() => setPeople(true)} />
          <Page view={view} desk={desk} clerk={clerk} />
          {people && <PeoplePanel view={view} clerk={clerk} onClose={() => setPeople(false)} />}
        </div>
      ) : (
        <Cover desk={desk} clerk={clerk} invite={invite} onTogether={onTogether} notice={notice} />
      )}
    </div>
  )
}

function Page({ view, desk, clerk }: { view: View; desk: Desk; clerk: Clerk }) {
  switch (view.phase) {
    case 'charge':
      return <ChargeScreen key={view.no} view={view} />
    case 'writing':
      return <WritingScreen view={view} drafts={desk.drafts} clerk={clerk} />
    case 'reading':
      return <ReadingScreen view={view} />
    case 'voting':
      return <VotingScreen view={view} clerk={clerk} />
    case 'verdict':
      return <VerdictScreen view={view} clerk={clerk} />
    default:
      return <DoneScreen view={view} clerk={clerk} />
  }
}
