import { useEffect, useState } from 'react'
import { giftNow, NERVE } from '../rules'
import { KIND_NAMES } from './card'
import type { Desk } from './desk'
import styles from './table.module.css'
import type { View } from './view'
import { t } from '../german'

/**
 * Losing on purpose. Says what it would get you right now, and asks once,
 * because it costs a heart and sits where a thumb rests.
 */
export function LieDown({ view, desk }: { view: View; desk: Desk }) {
  const [sure, setSure] = useState(false)
  const last = view.run.dignity === 1
  useEffect(() => {
    if (!sure) return
    const timer = window.setTimeout(() => setSure(false), 3000)
    return () => window.clearTimeout(timer)
  }, [sure])
  return (
    <button
      type="button"
      className={styles.lie}
      data-sure={sure || undefined}
      aria-disabled={view.busy}
      onClick={() => {
        if (view.busy) return
        if (sure) desk.do({ do: 'lie-down' })
        setSure(!sure)
      }}
    >
      <span className={styles.big}>{sure ? t('SURE?') : last ? t('GIVE UP') : t('LIE DOWN')}</span>
      <span className={styles.small}>{sure ? (last ? t('ends the run') : t('costs 1 ♥')) : last ? t('your last ♥') : t.any(`for a ${KIND_NAMES[giftNow(view.run)]} card`)}</span>
    </button>
  )
}

export function EndTurn({ view, desk }: { view: View; desk: Desk }) {
  const { nerve } = view.run.fight.you
  return (
    <div className={styles.end}>
      <span className={styles.nerve} aria-label={t('{n} nerve left', { n: nerve })}>
        <span className={styles.nerveCount}>{nerve}</span>
        <span className={styles.small}>{t('NERVE')}</span>
        <span className={styles.nervePips} aria-hidden="true">
          {Array.from({ length: Math.max(NERVE, nerve) }, (_, i) => (
            <i key={i} data-on={i < nerve || undefined} />
          ))}
        </span>
      </span>
      <button type="button" className={styles.endButton} data-pad-first aria-disabled={view.busy} onClick={() => desk.do({ do: 'end' })}>
        {t('END TURN')}
      </button>
    </div>
  )
}
