import { useState } from 'react'
import { Face } from '../art/face'
import { Judge } from '../art/judge'
import { LEAST, MOST } from '../rules'
import { Button } from './button'
import type { Clerk, Desk } from './clerk'
import styles from './cover.module.css'
import { Bust, Kana, Spine, Sticker, Title } from './sleeve'
import type { View } from './view'

/**
 * The cover, and the room everybody waits in. Who is here, how it goes in
 * three lines, and one button, which stays shut until there are three of you.
 */
export type CoverProps = {
  desk: Desk
  clerk: Clerk
  invite: string | null
  onTogether?: () => void
  notice: string | null
}

export function Cover({ desk, clerk, invite, onTogether, notice }: CoverProps) {
  const { line, view } = desk
  return (
    <div className={styles.cover} data-cover={line}>
      <Bust />
      <Spine />
      <div className={styles.body}>
        <header className={styles.head}>
          <span>KXB ARCADE</span>
          <span>
            {LEAST}-{MOST} LIARS
          </span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />
        <section className={styles.room} aria-label="Who is here">
          {/* On a phone the judge looks over the top of this; anywhere wider there is a bust of its own. */}
          <Judge className={styles.peek} />
          {line === 'open' && view && <Waiting view={view} />}
          <ol className={styles.how}>
            <li>One of you is charged with something silly.</li>
            <li>Everybody writes them an excuse. No names on it.</li>
            <li>The room votes. The least loved excuse gets a sympathy card.</li>
          </ol>
        </section>
        <footer className={styles.foot}>
          {line === 'finding' && <p role="status">Finding the others…</p>}
          {line === 'lost' && <p role="alert">Could not reach the room. Reload the page to try again.</p>}
          {line === 'alone' && <p>{notice ?? 'This one takes at least three people. Open it in a room to play.'}</p>}
          {line === 'alone' && onTogether && (
            <Button kind="big" onClick={onTogether}>
              OPEN A ROOM
            </Button>
          )}
          {line === 'open' && view && (
            <>
              {view.me ? (
                <Button kind="big" disabled={!view.enough} onClick={clerk.start}>
                  {view.enough ? 'OPEN THE COURT' : missing(view)}
                </Button>
              ) : (
                <p>The court is full. You can watch.</p>
              )}
              {invite && <Invite link={invite} />}
            </>
          )}
        </footer>
      </div>
    </div>
  )
}

const missing = (view: View): string => (LEAST - view.people.length === 1 ? 'WAITING FOR ONE MORE' : `WAITING FOR ${LEAST - view.people.length} MORE`)

function Waiting({ view }: { view: View }) {
  return (
    <>
      <ul className={styles.people}>
        {view.people.map((one) => (
          <li key={one.id} data-me={one.me || undefined}>
            <Face seat={one.seat} mood={view.enough ? 'done' : 'calm'} size={36} />
            <span>{one.me ? 'YOU' : one.name}</span>
          </li>
        ))}
        {Array.from({ length: Math.max(0, LEAST - view.people.length) }, (_, chair) => (
          <li key={chair} data-empty>
            <i />
            <span>EMPTY</span>
          </li>
        ))}
      </ul>
      {!view.enough && <p className={styles.three}>It takes three: one to blame, and two to disagree.</p>}
    </>
  )
}

function Invite({ link }: { link: string }) {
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
  return <Button onClick={() => void copy()}>{copied ? 'LINK COPIED' : 'COPY INVITE LINK'}</Button>
}
