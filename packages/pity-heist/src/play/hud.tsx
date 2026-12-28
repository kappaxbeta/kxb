import { useState } from 'react'
import { t } from '../german'
import { LOOT } from '../night'
import { ENOUGH } from '../rules'
import type { Crew, Desktop } from './crew'
import styles from './hud.module.css'
import { inOrder, JobChip } from './job-chip'
import { JOB_LINES } from './lines'
import { MuseumMap } from './museum-map'
import type { View } from './view'

/** The night's own screen. As little as there can be, because the thing to look at is the light on the floor. */
export function Hud({ desktop, view, crew }: { desktop: Desktop; view: View; crew: Crew }) {
  const [big, setBig] = useState(false)
  const ringing = view.alarm >= 0
  return (
    <div className={`${styles.hud} font-pixel`} data-hud data-ringing={ringing || undefined}>
      <div className={styles.top}>
        <div className={styles.stats}>
          <span className={styles.clock} role="timer" aria-label={ringing ? t('Until the shutters') : t('Until dawn')}>
            {ringing ? `0:${String(view.alarm).padStart(2, '0')}` : view.clock}
          </span>
          <span className={styles.bank} data-enough={view.bank >= view.need || undefined}>
            {t('LOOT {n}/{m}', { n: view.bank, m: view.need })}
          </span>
          <span className={styles.alert} role="img" aria-label={t('Guards\' alertness {n} of {m}', { n: view.alert, m: ENOUGH })}>
            {Array.from({ length: ENOUGH }, (_, step) => (
              <i key={step} data-on={step < view.alert || undefined} />
            ))}
          </span>
        </div>
        <div className={styles.corner}>
          <button type="button" aria-label={desktop.muted ? t('Sound on') : t('Sound off')} aria-pressed={desktop.muted} onClick={() => crew.mute()}>
            {desktop.muted ? t('MUTED') : t('SOUND')}
          </button>
          <button type="button" className={styles.map} aria-label={big ? t('Smaller map') : t('Bigger map')} aria-expanded={big} data-big={big || undefined} onClick={() => setBig(!big)}>
            <MuseumMap view={view} />
          </button>
        </div>
      </div>
      <ul className={styles.news} aria-live="polite">
        {desktop.news.map((item) => (
          <li key={item.id}>{item.text}</li>
        ))}
      </ul>
      <div className={styles.foot}>
        <div className={styles.card}>
          {view.jobs ? <Now view={view} /> : <p>{t('You are watching. There are four of them already.')}</p>}
        </div>
        {view.carrying && (
          <button type="button" className={styles.drop} onClick={() => crew.drop()}>
            {t('PUT DOWN')}
          </button>
        )}
      </div>
    </div>
  )
}

/** The one thing worth knowing at this moment. */
function Now({ view }: { view: View }) {
  const jobs = inOrder(view.jobs ?? [])
  const say = view.held
    ? t('You are being walked to the door. Enjoy the biscuit.')
    : view.leaving
      ? t('Everybody is here. Leaving…')
      : view.alarm >= 0
        ? t('Get to the green mat before the shutters come down!')
        : view.carrying
          ? t.any(`You have ${LOOT[view.carrying].name}. Take it to the green mat.`)
          : view.bank >= view.need
            ? t('That is enough. Everybody to the green mat, or go back for more.')
            : jobs.includes('keys') && view.lock > 0
              ? t('Picking the lock…')
              : null
  return (
    <>
      <p className={styles.jobs}>
        {jobs.map((job) => (
          <JobChip key={job} job={job} />
        ))}
      </p>
      {say ? <p>{say}</p> : jobs.map((job) => <p key={job}>{t.any(JOB_LINES[job])}</p>)}
    </>
  )
}
