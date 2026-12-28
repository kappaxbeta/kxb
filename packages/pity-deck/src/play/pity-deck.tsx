'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { usePad } from '@kxb/gamepad'
import { Defs } from '../art/defs'
import { ACTS } from '../rivals'
import { rivalOf } from '../rules'
import { Backdrop } from './backdrop'
import { EndTurn, LieDown } from './controls'
import { Cover } from './cover'
import { DeckPanel } from './deck-panel'
import { Desk } from './desk'
import { EndScreen } from './end-screen'
import { padSheet } from './gamepad'
import { Hand } from './hand'
import { HelpPanel } from './help-panel'
import { Hint } from './hint'
import { startKeys } from './keys'
import { LostScreen } from './lost-screen'
import { RivalStage } from './rival-stage'
import { startStagecraft } from './stagecraft'
import styles from './table.module.css'
import { TopBar } from './top-bar'
import { WonScreen } from './won-screen'
import { YouPanel } from './you-panel'
import { t } from '../german'

/**
 * Pity Deck: a card battler for one, where losing gives you better cards than
 * winning does.
 *
 * Folder map: ../rules is the whole game with no screen attached, ../cards and
 * ../rivals are what is in it, ../art draws both, ../scene is the sky and the
 * sparks. In here ./desk stands between the rules and the screen: it carries
 * out what you press and plays back what happened. This component only decides
 * what is on the table.
 */
export function PityDeck() {
  const [desk] = useState(() => new Desk())
  const view = useSyncExternalStore(desk.subscribe, desk.look, desk.first)
  const root = useRef<HTMLDivElement>(null)
  const [sheet] = useState(padSheet)
  usePad(sheet)
  const over = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!root.current || !over.current) return
    desk.open()
    const craft = startStagecraft(root.current, over.current)
    const deaf = desk.hear(craft.react)
    const stopKeys = startKeys(desk)
    return () => {
      stopKeys()
      deaf()
      craft.dispose()
      desk.close()
    }
  }, [desk])

  const { run, cover, panel, title, tells } = view
  const rival = rivalOf(run)
  const { at } = run.stage
  return (
    <div ref={root} className={`${styles.root} font-pixel`} data-thumbs>
      <Defs />
      <Backdrop act={cover ? 0 : rival.act - 1} sun={cover || rival.id !== 'sun'} />

      {!cover && (
        <main className={styles.table} inert={panel !== null || at !== 'fight'}>
          <TopBar view={view} desk={desk} />
          <RivalStage view={view} desk={desk} />
          <div className={styles.middle} data-at="middle">
            {tells ? (
              <p key={tells.id} className={styles.tells} role="status">
                {tells.text}
              </p>
            ) : (
              <Hint run={run} />
            )}
          </div>
          <YouPanel view={view} desk={desk} />
          <LieDown key={run.tries * 100 + run.rung} view={view} desk={desk} />
          <div className={styles.held}>
            <Hand view={view} desk={desk} />
          </div>
          <EndTurn view={view} desk={desk} />
        </main>
      )}

      {title !== null && !cover && (
        <div className={styles.act} role="status">
          <span>{t('ACT {n}', { n: title + 1 })}</span>
          <strong>{t(ACTS[title].name)}</strong>
          <span className={styles.actSub}>{t(ACTS[title].sub)}</span>
        </div>
      )}

      {!cover && panel === null && at === 'lost' && <LostScreen view={view} desk={desk} />}
      {!cover && panel === null && at === 'won' && <WonScreen view={view} desk={desk} />}
      {!cover && panel === null && (at === 'over' || at === 'champion') && <EndScreen view={view} desk={desk} />}
      {!cover && (panel === 'deck' || panel === 'tidy') && <DeckPanel view={view} desk={desk} tidy={panel === 'tidy'} />}
      {!cover && panel === 'help' && <HelpPanel desk={desk} />}

      <canvas ref={over} className={styles.sparks} aria-hidden="true" />
      {cover && <Cover view={view} desk={desk} />}
    </div>
  )
}
