import { useState } from 'react'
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
          <span>{LEAST}-{MOST} THIEVES</span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />
        <section className={styles.room} aria-label="Who is here">
          {line === 'open' && view ? <Room crew={crew} view={view} /> : <Jobs />}
        </section>
        <footer className={styles.foot}>
          {line === 'finding' && <p role="status">Finding the others…</p>}
          {line === 'lost' && <p role="alert">Could not reach the room. Reload the page to try again.</p>}
          {line === 'alone' && <p>{notice ?? 'This one takes at least two people. Open it in a room to play.'}</p>}
          {line === 'alone' && onTogether && (
            <button type="button" className={styles.start} data-pad-first onClick={onTogether}>
              OPEN A ROOM
            </button>
          )}
          {line === 'open' && view && (
            <>
              {!view.jobs && <p>There are four of them already. You can watch.</p>}
              {view.jobs && (
                <button type="button" className={styles.start} data-pad-first disabled={!view.enough} onClick={() => crew.start()}>
                  {view.enough ? 'BREAK IN' : 'WAITING FOR ONE MORE'}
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
              <b>{one.me ? 'YOU' : one.name}</b>
              <span className={styles.jobs}>
                {jobs.map((job) => (
                  <JobChip key={job} job={job} />
                ))}
              </span>
              {!one.me && view.jobs && jobs.some((job) => !mine.includes(job)) && (
                <button type="button" className={styles.swap} aria-label={`Swap jobs with ${one.name}`} onClick={() => crew.take(jobs.find((job) => !mine.includes(job))!)}>
                  SWAP
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {mine.map((job) => (
        <p key={job} className={styles.line}>
          <JobChip job={job} /> {JOB_LINES[job]}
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
          <JobChip job={job} /> {JOB_LINES[job]}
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
      window.prompt('Send this to your friends', link)
    }
  }
  return (
    <button type="button" className={styles.choice} data-full={full || undefined} onClick={() => void copy()}>
      {copied ? 'LINK COPIED' : 'COPY INVITE LINK'}
    </button>
  )
}
