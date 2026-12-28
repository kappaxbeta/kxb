import { useState } from 'react'
import { t } from '../german'
import { LEAST, MOST } from '../rules'
import styles from './cover.module.css'
import type { Crew, Desktop } from './crew'
import { inOrder, JobChip } from './job-chip'
import { JOB_LINES } from './lines'
import { Kana, Spine, Sticker, Title } from './sleeve'

/**
 * The cover, and the room everybody waits in. Who is here, who does what, and
 * one button, which stays shut until there are two of you.
 */
export type CoverProps = {
  desktop: Desktop
  crew: Crew
  invite: string | null
  onTogether?: () => void
  notice: string | null
}

export function Cover({ desktop, crew, invite, onTogether, notice }: CoverProps) {
  const { line, view } = desktop
  return (
    <div className={`${styles.cover} font-pixel`} data-cover={line}>
      <Spine />
      <div className={styles.body}>
        <header className={styles.head}>
          <span>KXB ARCADE</span>
          <span>{t('{n}-{m} THIEVES', { n: LEAST, m: MOST })}</span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />
        <section className={styles.room} aria-label={t('Who is here')}>
          {line === 'open' && view ? <Room crew={crew} view={view} /> : <Jobs />}
        </section>
        <footer className={styles.foot}>
          {line === 'finding' && <p role="status">{t('Finding the others…')}</p>}
          {line === 'lost' && <p role="alert">{t('Could not reach the room. Reload the page to try again.')}</p>}
          {line === 'alone' && <p>{notice ?? t('This one takes at least two people. Open it in a room to play.')}</p>}
          {line === 'alone' && onTogether && (
            <button type="button" className={styles.start} data-pad-first onClick={onTogether}>
              {t('OPEN A ROOM')}
            </button>
          )}
          {line === 'open' && view && (
            <>
              {!view.jobs && <p>{t('There are four of them already. You can watch.')}</p>}
              {view.jobs && (
                <button type="button" className={styles.start} data-pad-first disabled={!view.enough} onClick={() => crew.start()}>
                  {view.enough ? t('BREAK IN') : t('WAITING FOR ONE MORE')}
                </button>
              )}
              {invite && <Invite link={invite} full={view.people.length >= MOST} />}
            </>
          )}
        </footer>
      </div>
    </div>
  )
}

function Room({ crew, view }: { crew: Crew; view: NonNullable<Desktop['view']> }) {
  const mine = view.jobs ? inOrder(view.jobs) : []
  return (
    <>
      <ul className={styles.people}>
        {view.people.map((one) => {
          const jobs = inOrder(one.jobs)
          return (
            <li key={one.id} data-me={one.me || undefined}>
              <b>{one.me ? t('YOU') : one.name}</b>
              <span className={styles.jobs}>
                {jobs.map((job) => (
                  <JobChip key={job} job={job} />
                ))}
              </span>
              {!one.me && view.jobs && jobs.some((job) => !mine.includes(job)) && (
                <button type="button" className={styles.swap} aria-label={t('Swap jobs with {name}', { name: one.name })} onClick={() => crew.take(jobs.find((job) => !mine.includes(job))!)}>
                  {t('SWAP')}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {mine.map((job) => (
        <p key={job} className={styles.line}>
          <JobChip job={job} /> {t.any(JOB_LINES[job])}
        </p>
      ))}
    </>
  )
}

function Jobs() {
  return (
    <>
      {(['eyes', 'keys', 'hands'] as const).map((job) => (
        <p key={job} className={styles.line}>
          <JobChip job={job} /> {t.any(JOB_LINES[job])}
        </p>
      ))}
    </>
  )
}

/**
 * Out of sight once there are four, but its place is kept: the fourth thief
 * walking in must not slide BREAK IN out from under somebody's thumb.
 */
function Invite({ link, full }: { link: string; full: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // No clipboard here: a prompt is ugly and always works.
      window.prompt(t('Send this to your friends'), link)
    }
  }
  return (
    <button type="button" className={styles.choice} data-full={full || undefined} onClick={() => void copy()}>
      {copied ? t('LINK COPIED') : t('COPY INVITE LINK')}
    </button>
  )
}
