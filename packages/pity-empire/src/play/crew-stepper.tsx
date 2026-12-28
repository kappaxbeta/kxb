import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'

/** How many people work somewhere: as many as can be spared, or a number somebody chose. */
export function CrewStepper({ desk, planet, id, name, staff, jobs, crew }: { desk: Desk; planet: number; id: number; name: string; staff: number; jobs: number; crew: number }) {
  const now = staff < 0 ? Math.round(crew) : staff
  const send = (count: number) => desk.order({ do: 'staff', planet, id, count })
  return (
    <span className={styles.stepper} role="group" aria-label={t('People working at {name}', { name })}>
      <button type="button" aria-label={t('One fewer')} disabled={now <= 0} onClick={() => send(now - 1)}>
        −
      </button>
      <output aria-live="polite">
        <b>{staff < 0 ? Math.round(crew * 10) / 10 : now}</b>/{jobs}
      </output>
      <button type="button" aria-label={t('One more')} disabled={now >= jobs} onClick={() => send(now + 1)}>
        +
      </button>
      <button type="button" className={styles.auto} aria-pressed={staff < 0} onClick={() => send(staff < 0 ? now : -1)}>
        {t('AUTO')}
      </button>
    </span>
  )
}
